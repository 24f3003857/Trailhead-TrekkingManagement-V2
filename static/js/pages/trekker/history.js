const TrekkerHistory = {
  components: { TrekkerNav },
  template: `
    <div>
      <trekker-nav></trekker-nav>
      <table class="table">
        <thead><tr><th>Trek</th><th>Dates</th><th>Booked on</th><th>Status</th></tr></thead>
        <tr v-for="b in bookings" :key="b.id">
          <td>{{ b.trek.title }}<div class="small text-muted">{{ b.trek.region }}</div></td>
          <td>{{ b.trek.start_date }} &rarr; {{ b.trek.end_date }}</td>
          <td>{{ b.booked_on.slice(0, 10) }}</td>
          <td><span class="badge" :class="b.status === 'Completed' ? 'bg-success' : 'bg-secondary'">{{ b.status }}</span></td>
        </tr>
        <tr v-if="!bookings.length"><td colspan="4" class="text-muted">No past treks yet.</td></tr>
      </table>
    </div>`,
  data() { return { bookings: [] }; },
  async created() { this.bookings = (await api('/trekker/history')).bookings; }
};
