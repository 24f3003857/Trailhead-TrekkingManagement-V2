import csv
import json
import os
import smtplib
import sys
import urllib.request
from datetime import date, timedelta
from email.mime.text import MIMEText

from celery import Celery
from celery.schedules import crontab

# Make sibling modules (app, models) importable inside the Celery worker.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from config import Config

celery = Celery('tasks', broker=Config.REDIS_URL, backend=Config.REDIS_URL)
celery.conf.timezone = 'Asia/Kolkata'
celery.conf.broker_connection_retry_on_startup = True
celery.conf.beat_schedule = {
    'daily-reminders': {'task': 'tasks.daily_reminders', 'schedule': crontab(hour=18, minute=0)},
    'monthly-report': {'task': 'tasks.monthly_report', 'schedule': crontab(hour=8, minute=0, day_of_month=1)},
}


def app_context():
    # Imported here to avoid a circular import (routes -> tasks -> app -> routes).
    from app import app
    return app.app_context()


def send_email(to, subject, body, html=False):
    msg = MIMEText(body, 'html' if html else 'plain')
    msg['Subject'], msg['From'], msg['To'] = subject, Config.MAIL_FROM, to
    with smtplib.SMTP(Config.SMTP_HOST, Config.SMTP_PORT) as server:
        server.send_message(msg)


def notify(to, text):
    """Google Chat webhook if configured, otherwise email."""
    if Config.CHAT_WEBHOOK_URL:
        req = urllib.request.Request(Config.CHAT_WEBHOOK_URL, data=json.dumps({'text': text}).encode(),
                                     headers={'Content-Type': 'application/json'})
        urllib.request.urlopen(req, timeout=10)
    else:
        send_email(to, 'Trailhead notification', text)


@celery.task
def daily_reminders():
    from models import Trek, BOOKING_BOOKED
    with app_context():
        tomorrow = date.today() + timedelta(days=1)
        sent = 0
        for trek in Trek.query.filter_by(start_date=tomorrow).all():
            for b in trek.bookings:
                if b.status == BOOKING_BOOKED:
                    notify(b.trekker.email, f'Reminder: "{trek.title}" ({trek.region}) starts tomorrow, {tomorrow}.')
                    sent += 1
        return sent


@celery.task
def monthly_report():
    from models import db, User, Trek, Booking, ROLE_ADMIN, BOOKING_COMPLETED
    with app_context():
        today = date.today()
        start = (today.replace(day=1) - timedelta(days=1)).replace(day=1)
        end = today.replace(day=1)
        completed = Trek.query.filter(Trek.status == 'Completed',
                                      Trek.end_date >= start, Trek.end_date < end).all()
        participants = sum(sum(1 for b in t.bookings if b.status == BOOKING_COMPLETED) for t in completed)
        popular = (db.session.query(Trek.title, db.func.count(Booking.id))
                   .join(Booking).group_by(Trek.id)
                   .order_by(db.func.count(Booking.id).desc()).limit(5).all())

        rows = ''.join(f'<tr><td>{t}</td><td>{n}</td></tr>' for t, n in popular)
        html = (f'<h2>Trailhead report: {start:%B %Y}</h2>'
                f'<p>Treks completed: <b>{len(completed)}</b><br>Participants: <b>{participants}</b></p>'
                f'<h3>Popular treks</h3><table border="1" cellpadding="4">'
                f'<tr><th>Trek</th><th>Bookings</th></tr>{rows}</table>')

        for admin in User.query.filter_by(role=ROLE_ADMIN).all():
            send_email(admin.email, f'Trailhead monthly report - {start:%B %Y}', html, html=True)
        return len(completed)


@celery.task
def export_csv(user_id):
    from models import db, User, Booking
    with app_context():
        user = db.session.get(User, user_id)
        os.makedirs(Config.EXPORT_DIR, exist_ok=True)
        path = os.path.join(Config.EXPORT_DIR, f'{user_id}.csv')
        with open(path, 'w', newline='') as f:
            w = csv.writer(f)
            w.writerow(['user_id', 'trek', 'location', 'status', 'start_date', 'end_date', 'booked_on'])
            for b in Booking.query.filter_by(trekker_id=user_id).order_by(Booking.booked_on).all():
                w.writerow([user_id, b.trek.title, b.trek.region, b.status,
                            b.trek.start_date, b.trek.end_date, b.booked_on.date()])
        try:
            notify(user.email, 'Your Trailhead trek history CSV export is ready to download.')
        except OSError:
            pass  # export still succeeds if mail/webhook is down
        return path
