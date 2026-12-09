import os

from flask import Blueprint, jsonify, request, send_file
from flask_login import login_required, current_user
from werkzeug.security import generate_password_hash

from models import (db, Trek, Booking, DIFFICULTIES,
                    BOOKING_BOOKED, BOOKING_CANCELLED, BOOKING_COMPLETED)
from cache import get_or_set, clear
from routes import role_required
from routes.admin import trek_json

trekker_bp = Blueprint('trekker', __name__, url_prefix='/trekker')


def my_booking_for(trek_id):
    return Booking.query.filter_by(trekker_id=current_user.id, trek_id=trek_id,
                                   status=BOOKING_BOOKED).first()


def booking_json(booking):
    return {'id': booking.id, 'status': booking.status, 'payment_status': booking.payment_status,
            'booked_on': booking.booked_on.isoformat(), 'trek': trek_json(booking.trek)}


def profile_json(user):
    return {'full_name': user.full_name, 'email': user.email, 'phone': user.phone}


@trekker_bp.route('/dashboard')
@login_required
@role_required('trekker')
def dashboard():
    my_bookings = (Booking.query.filter_by(trekker_id=current_user.id)
                   .order_by(Booking.booked_on.desc()).all())
    counts = {
        'active': sum(1 for b in my_bookings if b.status == BOOKING_BOOKED),
        'completed': sum(1 for b in my_bookings if b.status == BOOKING_COMPLETED),
        'cancelled': sum(1 for b in my_bookings if b.status == BOOKING_CANCELLED),
        'open treks': Trek.query.filter_by(status='Open').count(),
    }
    return jsonify(counts=counts, bookings=[booking_json(b) for b in my_bookings[:5]])


@trekker_bp.route('/treks')
@login_required
@role_required('trekker')
def treks():
    term = request.args.get('q', '').strip()
    difficulty = request.args.get('difficulty', '')
    region = request.args.get('region', '').strip()
    max_days = request.args.get('max_days', '')

    def load():
        query = Trek.query.filter(Trek.status.in_(['Open', 'Approved']))
        if term:
            query = query.filter(Trek.title.ilike(f'%{term}%'))
        if difficulty:
            query = query.filter_by(difficulty=difficulty)
        if region:
            query = query.filter(Trek.region.ilike(f'%{region}%'))
        if max_days.isdigit():
            query = query.filter(Trek.duration_days <= int(max_days))
        return [trek_json(t) for t in query.order_by(Trek.start_date).all()]

    key = f'treks:{term.lower()}|{difficulty}|{region.lower()}|{max_days}'
    return jsonify(treks=get_or_set(key, 300, load), difficulties=DIFFICULTIES)


@trekker_bp.route('/treks/<int:trek_id>')
@login_required
@role_required('trekker')
def trek_detail(trek_id):
    trek = Trek.query.get_or_404(trek_id)
    existing = my_booking_for(trek.id)
    return jsonify(trek=trek_json(trek), booking_id=existing.id if existing else None)


@trekker_bp.route('/treks/<int:trek_id>/book', methods=['POST'])
@login_required
@role_required('trekker')
def book_trek(trek_id):
    trek = Trek.query.get_or_404(trek_id)

    if trek.status != 'Open':
        return jsonify(error=f'"{trek.title}" is not open for booking right now.'), 400
    if my_booking_for(trek.id):
        return jsonify(error='You have already booked this trek.'), 400
    if trek.available_slots <= 0:
        return jsonify(error=f'"{trek.title}" is fully booked.'), 400

    booking = Booking(trekker_id=current_user.id, trek_id=trek.id)
    db.session.add(booking)
    trek.available_slots -= 1
    db.session.commit()
    clear('treks:')
    return jsonify(booking_json(booking)), 201


@trekker_bp.route('/bookings')
@login_required
@role_required('trekker')
def bookings():
    my_bookings = (Booking.query.filter_by(trekker_id=current_user.id, status=BOOKING_BOOKED)
                   .order_by(Booking.booked_on.desc()).all())
    return jsonify(bookings=[booking_json(b) for b in my_bookings])


@trekker_bp.route('/history')
@login_required
@role_required('trekker')
def history():
    past = (Booking.query.filter(Booking.trekker_id == current_user.id,
                                 Booking.status.in_([BOOKING_COMPLETED, BOOKING_CANCELLED]))
            .order_by(Booking.booked_on.desc()).all())
    return jsonify(bookings=[booking_json(b) for b in past])


@trekker_bp.route('/export', methods=['POST'])
@login_required
@role_required('trekker')
def start_export():
    from tasks import export_csv
    job = export_csv.delay(current_user.id)
    return jsonify(task_id=job.id), 202


@trekker_bp.route('/export/<task_id>')
@login_required
@role_required('trekker')
def export_status(task_id):
    from tasks import export_csv
    job = export_csv.AsyncResult(task_id)
    if not job.ready():
        return jsonify(state=job.state)
    if job.failed():
        return jsonify(state='FAILURE', error='Export failed.'), 500
    path = job.result
    # Only let users download their own file.
    if os.path.basename(path) != f'{current_user.id}.csv':
        return jsonify(error='Forbidden'), 403
    if request.args.get('download'):
        return send_file(path, as_attachment=True, download_name='trek_history.csv')
    return jsonify(state='SUCCESS')


@trekker_bp.route('/bookings/<int:booking_id>/cancel', methods=['POST'])
@login_required
@role_required('trekker')
def cancel_booking(booking_id):
    booking = Booking.query.filter_by(id=booking_id, trekker_id=current_user.id).first_or_404()

    if booking.status != BOOKING_BOOKED:
        return jsonify(error='That booking can no longer be cancelled.'), 400

    booking.status = BOOKING_CANCELLED
    booking.trek.available_slots = min(booking.trek.available_slots + 1, booking.trek.total_slots)
    db.session.commit()
    clear('treks:')
    return jsonify(booking_json(booking))


@trekker_bp.route('/profile')
@login_required
@role_required('trekker')
def profile():
    return jsonify(profile_json(current_user))


@trekker_bp.route('/profile', methods=['PUT'])
@login_required
@role_required('trekker')
def update_profile():
    data = request.get_json(silent=True) or {}
    if not (data.get('full_name') or '').strip():
        return jsonify(error='Name is required.'), 400

    current_user.full_name = data['full_name'].strip()
    current_user.phone = data.get('phone')
    if data.get('new_password'):
        current_user.password_hash = generate_password_hash(data['new_password'])
    db.session.commit()
    return jsonify(profile_json(current_user))
