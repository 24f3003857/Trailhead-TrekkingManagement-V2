// Manage one assigned trek: slots, status, stage and participants.
const StaffTrek = {
  components: { StaffNav },
  template: `
    <div>
      <staff-nav></staff-nav>
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <div v-if="trek">
        <h4>{{ trek.title }}</h4>
        <p class="text-muted">{{ trek.region }} &middot; {{ trek.start_date }} &rarr; {{ trek.end_date }}
          &middot; {{ trek.seats_taken }}/{{ trek.total_slots }} booked</p>

        <div class="alert d-flex align-items-center gap-3" :class="stageInfo.cls">
          <span class="badge fs-6" :class="stageInfo.badge">{{ trek.status }}</span>
          <span>{{ stageInfo.text }}</span>
        </div>

        <form v-if="!locked" @submit.prevent="save" class="row g-2 align-items-end mb-3">
          <div class="col-md-3">
            <label class="form-label">Seats open for booking</label>
            <input v-model.number="f.available_slots" type="number" min="0"
                   :max="trek.total_slots - trek.seats_taken" class="form-control">
            <div class="form-text">Up to {{ trek.total_slots - trek.seats_taken }} ({{ trek.seats_taken }} already booked)</div>
          </div>
          <div class="col-md-3">
            <label class="form-label">Bookings</label>
            <select v-model="f.status" class="form-select">
              <option v-if="!statuses.includes(trek.status)" :value="trek.status">{{ trek.status }} (not open yet)</option>
              <option value="Open">Open - trekkers can book</option>
              <option value="Closed">Closed - no new bookings</option>
            </select>
          </div>
          <div class="col-md-2"><button class="btn btn-primary">Save</button></div>
        </form>

        <div class="mb-4">
          <button v-if="trek.status !== 'Ongoing' && !locked" type="button" class="btn btn-warning"
                  @click="stage('Ongoing')">Start trek (mark ongoing)</button>
          <button v-if="trek.status !== 'Completed'" type="button" class="btn btn-success ms-2"
                  @click="stage('Completed')">Finish trek (mark completed)</button>
        </div>

        <h5>Participants</h5>
        <table class="table">
          <thead><tr><th>Name</th><th>Contact</th><th>Status</th><th>Payment</th><th></th></tr></thead>
          <tr v-for="p in participants" :key="p.id">
            <td>{{ p.name }}</td>
            <td>{{ p.email }}<div class="small text-muted">{{ p.phone }}</div></td>
            <td>{{ p.status }}</td>
            <td>
              <span class="badge me-2" :class="p.payment_status === 'Paid' ? 'bg-success' : 'bg-secondary'">{{ p.payment_status }}</span>
              <button class="btn btn-sm btn-link p-0" @click="pay(p)">
                {{ p.payment_status === 'Paid' ? 'Undo' : 'Mark paid' }}</button>
            </td>
            <td><button v-if="p.status === 'Booked'" class="btn btn-sm btn-outline-danger" @click="removeP(p)">Remove</button></td>
          </tr>
          <tr v-if="!participants.length"><td colspan="5" class="text-muted">No participants yet.</td></tr>
        </table>
      </div>
    </div>`,
  data() { return { trek: null, participants: [], statuses: [], f: {}, error: '' }; },
  created() { this.load(); },
  computed: {
    locked() { return ['Ongoing', 'Completed'].includes(this.trek.status); },
    stageInfo() {
      const m = {
        Approved: ['alert-secondary', 'bg-secondary', 'Approved by admin. Set bookings to Open so trekkers can join.'],
        Open: ['alert-info', 'bg-info text-dark', 'Trekkers can book this trek right now.'],
        Closed: ['alert-secondary', 'bg-dark', 'Bookings are closed. Existing participants keep their seats.'],
        Ongoing: ['alert-warning', 'bg-warning text-dark', 'Trek is underway. Bookings are locked; finish the trek when it ends.'],
        Completed: ['alert-success', 'bg-success', 'Trek finished. Participants have it in their booking history.']
      };
      const [cls, badge, text] = m[this.trek.status] || ['alert-light', 'bg-light text-dark', ''];
      return { cls, badge, text };
    }
  },
  methods: {
    url() { return '/staff/treks/' + this.$route.params.id; },
    async load() {
      try {
        const d = await api(this.url());
        this.trek = d.trek; this.participants = d.participants; this.statuses = d.statuses;
        this.f = { available_slots: d.trek.available_slots, status: d.trek.status };
      } catch (e) { this.error = e.message; }
    },
    async run(fn) {
      this.error = '';
      try { await fn(); await this.load(); } catch (e) { this.error = e.message; }
    },
    save() { return this.run(() => api(this.url(), 'PUT', this.f)); },
    stage(s) {
      const msg = s === 'Completed'
        ? 'Finish this trek? Participants move to history and this cannot be undone.'
        : 'Start this trek? Bookings will be locked.';
      if (!confirm(msg)) return;
      return this.run(() => api(this.url() + '/stage', 'POST', { stage: s }));
    },
    pay(p) {
      // Payment is bookkeeping only; seats are held by the booking itself
      return this.run(() => api(`/staff/bookings/${p.id}/payment`, 'POST')); },
    removeP(p) {
      if (!confirm(`Remove ${p.name} from this trek?`)) return;
      return this.run(() => api(`/staff/bookings/${p.id}/remove`, 'POST'));
    }
  }
};
