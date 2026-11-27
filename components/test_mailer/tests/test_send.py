import os
import socket
import sys
import threading
import unittest
from email import message_from_bytes

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from test_mailer import Refused, is_test_address, render, build, send


class _Fake(threading.Thread):
    """A tiny SMTP server: takes one message."""

    def __init__(self):
        super().__init__(daemon=True)
        self.sock = socket.socket()
        self.sock.bind(('127.0.0.1', 0))
        self.sock.listen(1)
        self.port = self.sock.getsockname()[1]
        self.data, self.rcpt = b'', []

    def run(self):
        c, _ = self.sock.accept()
        f = c.makefile('rb')
        c.sendall(b'220 fake\r\n')
        while True:
            line = f.readline()
            if not line:
                break
            cmd = line.strip().upper()
            if cmd.startswith(b'EHLO') or cmd.startswith(b'HELO'):
                c.sendall(b'250 fake\r\n')
            elif cmd.startswith(b'RCPT'):
                self.rcpt.append(line.strip()[8:].strip(b'<>').decode())
                c.sendall(b'250 ok\r\n')
            elif cmd == b'DATA':
                c.sendall(b'354 go\r\n')
                buf = b''
                while True:
                    l = f.readline()
                    if l in (b'.\r\n', b''):
                        break
                    buf += l
                self.data = buf
                c.sendall(b'250 queued\r\n')
            elif cmd == b'QUIT':
                c.sendall(b'221 bye\r\n')
                break
            else:
                c.sendall(b'250 ok\r\n')
        c.close()
        self.sock.close()


class T(unittest.TestCase):
    def test_addresses(self):
        for a in ('owner@harborandpine.test', 'Ann <ann@example.test>', 'x@example.com', 'y@mail.example.org'):
            self.assertTrue(is_test_address(a), a)
        for a in ('someone@gmail.com', 'a@example.test.com', 'nobody', '', 'a@testexample.com'):
            self.assertFalse(is_test_address(a), a)

    def test_refused_before_connect(self):
        with self.assertRaises(Refused):
            send(['ok@example.test', 'real@gmail.com'], 's', 't', host='127.0.0.1', port=1)

    def test_render(self):
        self.assertEqual(render('Hi {name}, {x}', {'name': 'Ann'}), 'Hi Ann, {x}')
        self.assertEqual(render('<b>{n}</b>', {'n': '<i>'}, html=True), '<b>&lt;i&gt;</b>')

    def test_build_and_send(self):
        m = build('o@example.test', 'Sub', 'plain', '<p>html</p>')
        self.assertTrue(m.is_multipart())
        srv = _Fake()
        srv.start()
        r = send('o@example.test', 'Report', 'plain body', '<p>html body</p>', host='127.0.0.1', port=srv.port)
        srv.join(5)
        self.assertTrue(r['ok'])
        self.assertEqual(srv.rcpt, ['o@example.test'])
        msg = message_from_bytes(srv.data)
        self.assertEqual(msg['Subject'], 'Report')
        kinds = [p.get_content_type() for p in msg.walk()]
        self.assertIn('text/plain', kinds)
        self.assertIn('text/html', kinds)


if __name__ == '__main__':
    unittest.main()
