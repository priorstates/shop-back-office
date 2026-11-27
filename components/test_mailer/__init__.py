"""test_mailer: mail to the test inbox only (localhost:1025, no login)."""
from .mailer import HOST, PORT, Refused, is_test_address, render, build, send

__all__ = ['HOST', 'PORT', 'Refused', 'is_test_address', 'render', 'build', 'send']
