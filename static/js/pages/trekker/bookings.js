const TrekkerBookings = {
  components: { TrekkerNav },
  template: `
    <div>
      <trekker-nav></trekker-nav>
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <table class="table">
        <thead><tr><th>Trek</th><th>Dates</th><th>Booked on</th><th>Payment</th><th></th></tr></thead>
        <tr v-for="b in bookings" :key="b.id">
          <td>{{ b.trek.title }}<div class="small text-muted">{{ b.trek.region }} &middot; {{ b.trek.status }}</div></td>
          <td>{{ b.trek.start_date }} &rarr; {{ b.trek.end_date }}</td>
          <td>{{ b.booked_on.slice(0, 10) }}</td>
          <td>{{ b.payment_status }}</td>
          <td><button class="btn btn-sm btn-outline-danger" @click="cancel(b)">Cancel</button></td>
        </tr>
        <tr v-if="!bookings.length"><td colspan="5" class="text-muted">No active bookings.</td></tr>
      </table>
    </div>`,
  data() { return { bookings: [], error: '' }; },
  created() { this.load(); },
  methods: {
    async load() { this.bookings = (await api('/trekker/bookings')).bookings; },
    async cancel(b) {
      if (!confirm('Cancel your booking for "' + b.trek.title + '"?')) return;
      this.error = '';
      try {
        await api('/trekker/bookings/' + b.id + '/cancel', 'POST');
        await this.load();
      } catch (e) { this.error = e.message; }
    }
  }
};
