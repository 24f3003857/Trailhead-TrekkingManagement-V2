import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
INSTANCE_DIR = os.path.join(BASE_DIR, 'instance')

os.makedirs(INSTANCE_DIR, exist_ok=True)


class Config:
    SECRET_KEY = 'trailhead-dev-key'
    SQLALCHEMY_DATABASE_URI = 'sqlite:///' + os.path.join(INSTANCE_DIR, 'trailhead.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    # M7: background jobs
    REDIS_URL = os.environ.get('REDIS_URL', 'redis://localhost:6379/0')
    SMTP_HOST = os.environ.get('SMTP_HOST', 'localhost')   # MailHog
    SMTP_PORT = int(os.environ.get('SMTP_PORT', 1025))
    MAIL_FROM = os.environ.get('MAIL_FROM', 'noreply@trailhead.local')
    CHAT_WEBHOOK_URL = os.environ.get('CHAT_WEBHOOK_URL', '')  # Google Chat; empty = use email
    EXPORT_DIR = os.path.join(INSTANCE_DIR, 'exports')
