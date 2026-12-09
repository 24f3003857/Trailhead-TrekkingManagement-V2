from flask import Blueprint, jsonify, request, abort
from flask_login import login_required, current_user
from werkzeug.security import generate_password_hash

from models import (db, StaffProfile, Trek, Booking,
                    BOOKING_BOOKED, BOOKING_CANCELLED, BOOKING_COMPLETED)
from cache import clear
from routes import role_required
from routes.admin import trek_json

staff_bp = Blueprint('staff', __name__, url_prefix='/staff')

# Booking-window statuses a guide can pick; Ongoing/Completed go through the stage buttons
GUIDE_STATUSES = ['Open', 'Closed']
LOCKED_STATUSES = ('Ongoing', 'Completed')


def my_trek_or_403(trek_id):
    # Ownership check
    trek = Trek.query.get_or_404(trek_id)
    if trek.guide_id != current_user.id:
        abort(403)
    return trek


def participant_json(booking):
    return {'id': booking.id, 'name': booking.trekker.full_name, 'email': booking.trekker.email,
            'phone': booking.trekker.phone, 'status': booking.status,
            'payment_status': booking.payment_status, 'booked_on': booking.booked_on.isoformat()}


def profile_json(user):
    p = user.staff_profile
    return {'full_name': user.full_name, 'email': user.email, 'phone': user.phone,
            'experience_years': p.experience_years if p else 0,
            'specialisation': p.specialisation if p else None,
            'base_region': p.base_region if p else None, 'bio': p.bio if p else None}


def my_treks():
    return Trek.query.filter_by(guide_id=current_user.id).order_by(Trek.start_date).all()


@staff_bp.route('/dashboard')
@login_required
@role_required('staff')
def dashboard():
    treks = my_treks()
    counts = {
        'assigned': len(treks),
        'open': sum(1 for t in treks if t.status == 'Open'),
        'completed': sum(1 for t in treks if t.status == 'Completed'),
        'trekkers': sum(t.seats_taken for t in treks),
    }
    return jsonify(counts=counts, treks=[trek_json(t) for t in treks[:5]])


@staff_bp.route('/treks')
@login_required
@role_required('staff')
def treks():
    return jsonify(treks=[trek_json(t) for t in my_treks()])


@staff_bp.route('/treks/<int:trek_id>')
@login_required
@role_required('staff')
def manage_trek(trek_id):
    trek = my_trek_or_403(trek_id)
    participants = [b for b in trek.bookings if b.status != BOOKING_CANCELLED]
    return jsonify(trek=trek_json(trek), participants=[participant_json(b) for b in participants],
                   statuses=GUIDE_STATUSES)


@staff_bp.route('/treks/<int:trek_id>', methods=['PUT'])
@login_required
@role_required('staff')
def update_trek(trek_id):
    trek = my_trek_or_403(trek_id)
    if trek.status in LOCKED_STATUSES:
        return jsonify(error=f'This trek is {trek.status.lower()} - slots and booking status can no longer change.'), 400
    data = request.get_json(silent=True) or {}

    try:
        seats_left = int(data.get('available_slots'))
    except (TypeError, ValueError):
        return jsonify(error='Available slots must be a number.'), 400
    free_capacity = trek.total_slots - trek.seats_taken
    if seats_left < 0 or seats_left > free_capacity:
        return jsonify(error=f'Available slots must be between 0 and {free_capacity}.'), 400

    status = data.get('status')
    if status not in GUIDE_STATUSES and status != trek.status:
        return jsonify(error='Status must be Open or Closed.'), 400

    trek.available_slots = seats_left
    trek.status = status
    db.session.commit()
    clear('treks:')
    return jsonify(trek_json(trek))


def complete_bookings(trek):
    for booking in trek.bookings:
        if booking.status == BOOKING_BOOKED:
            booking.status = BOOKING_COMPLETED


@staff_bp.route('/treks/<int:trek_id>/stage', methods=['POST'])
@login_required
@role_required('staff')
def set_stage(trek_id):
    # Stage switch
    trek = my_trek_or_403(trek_id)
    stage = (request.get_json(silent=True) or {}).get('stage')
    if stage not in ('Ongoing', 'Completed'):
        return jsonify(error='Invalid stage.'), 400
    if trek.status == 'Completed' or trek.status == stage:
        return jsonify(error=f'Trek is already {trek.status.lower()}.'), 400

    trek.status = stage
    trek.available_slots = 0
    if stage == 'Completed':
        complete_bookings(trek)
    db.session.commit()
    clear('treks:')
    return jsonify(trek_json(trek))


@staff_bp.route('/bookings/<int:booking_id>/payment', methods=['POST'])
@login_required
@role_required('staff')
def mark_payment(booking_id):
    booking = Booking.query.get_or_404(booking_id)
    my_trek_or_403(booking.trek_id)

    booking.payment_status = 'Paid' if booking.payment_status == 'Pending' else 'Pending'
    db.session.commit()
    return jsonify(participant_json(booking))


@staff_bp.route('/bookings/<int:booking_id>/remove', methods=['POST'])
@login_required
@role_required('staff')
def remove_participant(booking_id):
    booking = Booking.query.get_or_404(booking_id)
    trek = my_trek_or_403(booking.trek_id)

    if booking.status != BOOKING_BOOKED:
        return jsonify(error='Only active bookings can be removed.'), 400

    booking.status = BOOKING_CANCELLED
    trek.available_slots = min(trek.available_slots + 1, trek.total_slots)
    db.session.commit()
    clear('treks:')
    return jsonify(participant_json(booking))


@staff_bp.route('/profile', methods=['GET', 'PUT'])
@login_required
@role_required('staff')
def profile():
    if current_user.staff_profile is None:
        current_user.staff_profile = StaffProfile()
        db.session.commit()

    if request.method == 'PUT':
        data = request.get_json(silent=True) or {}
        if not data.get('full_name'):
            return jsonify(error='Name is required.'), 400
        current_user.full_name = data['full_name']
        current_user.phone = data.get('phone')

        p = current_user.staff_profile
        p.experience_years = int(data.get('experience_years') or 0)
        p.specialisation = data.get('specialisation')
        p.base_region = data.get('base_region')
        p.bio = data.get('bio')

        if data.get('new_password'):
            current_user.password_hash = generate_password_hash(data['new_password'])
        db.session.commit()

    return jsonify(profile_json(current_user))
