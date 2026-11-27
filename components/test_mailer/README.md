# test_mailer

Sends mail to the test inbox only: SMTP `localhost:1025`, no login, no TLS. Every recipient must be on a test domain
(`.test`, `.example`, `.invalid`, `.localhost`, `example.com/.net/.org`); anything else raises `Refused` before a
connection is made.

```python
from _components.test_mailer import send, render
send('owner@harborandpine.test', 'Daily report', text, html=html)
```
