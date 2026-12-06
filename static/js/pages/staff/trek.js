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

        <form @submit.prevent="save" class="row g-2 align-items-end mb-3">
          <div class="col-md-3">
            <label class="form-label">Available slots</label>
            <input v-model.number="f.available_slots" type="number" min="0" class="form-control">
          </div>
          <div class="col-md-3">
            <label class="form-label">Status</label>
            <select v-model="f.status" class="form-select"><option v-for="s in statuses" :key="s">{{ s }}</option></select>
          </div>
          <div class="col-md-6">
            <button class="btn btn-primary">Save</button>
            <button type="button" class="btn btn-outline-warning ms-2" @click="stage('Ongoing')"
                    :disabled="trek.status === 'Ongoing' || trek.status === 'Completed'">Mark ongoing</button>
            <button type="button" class="btn btn-outline-success ms-2" @click="stage('Completed')"
                    :disabled="trek.status === 'Completed'">Mark completed</button>
          </div>
        </form>

        <h5>Participants</h5>
        <table class="table">
          <thead><tr><th>Name</th><th>Contact</th><th>Status</th><th>Payment</th><th></th></tr></thead>
          <tr v-for="p in participants" :key="p.id">
            <td>{{ p.name }}</td>
            <td>{{ p.email }}<div class="small text-muted">{{ p.phone }}</div></td>
            <td>{{ p.status }}</td>
            <td><button class="btn btn-sm" :class="p.payment_status === 'Paid' ? 'btn-success' : 'btn-outline-secondary'"
                        @click="pay(p)">{{ p.payment_status }}</button></td>
            <td><button v-if="p.status === 'Booked'" class="btn btn-sm btn-outline-danger" @click="removeP(p)">Remove</button></td>
          </tr>
          <tr v-if="!participants.length"><td colspan="5" class="text-muted">No participants yet.</td></tr>
        </table>
      </div>
    </div>`,
  data() { return { trek: null, participants: [], statuses: [], f: {}, error: '' }; },
  created() { this.load(); },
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
      if (s === 'Completed' && !confirm('Mark this trek completed? Active bookings move to history.')) return;
      return this.run(() => api(this.url() + '/stage', 'POST', { stage: s }));
    },
    pay(p) { return this.run(() => api(`/staff/bookings/${p.id}/payment`, 'POST')); },
    removeP(p) {
      if (!confirm(`Remove ${p.name} from this trek?`)) return;
      return this.run(() => api(`/staff/bookings/${p.id}/remove`, 'POST'));
    }
  }
};
