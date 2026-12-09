const AdminBookings = {
  components: { AdminNav },
  template: `
    <div>
      <admin-nav></admin-nav>
      <select v-model="status" @change="load" class="form-select mb-3 w-auto">
        <option value="">All statuses</option>
        <option>Booked</option><option>Cancelled</option><option>Completed</option>
      </select>
      <table class="table table-bordered">
        <thead><tr><th class="text-center">ID</th><th>Trekker</th><th>Trek</th><th>Status</th><th>Payment</th><th>Booked on</th></tr></thead>
        <tr v-for="b in bookings" :key="b.id">
          <td class="text-center">{{ b.id }}</td><td>{{ b.trekker }}</td><td>{{ b.trek }}</td>
          <td>{{ b.status }}</td><td>{{ b.payment_status }}</td><td>{{ b.booked_on.slice(0, 10) }}</td>
        </tr>
        <tr v-if="!bookings.length"><td colspan="6" class="text-center text-muted">No bookings found.</td></tr>
      </table>
    </div>`,
  data() { return { bookings: [], status: '' }; },
  created() { this.load(); },
  methods: {
    async load() { this.bookings = (await api('/admin/bookings?status=' + this.status)).bookings; }
  }
};
