// Shared trekker tab bar.
const TrekkerNav = {
  template: `
    <ul class="nav nav-tabs mb-3">
      <li class="nav-item"><router-link class="nav-link" active-class="active" to="/trekker/dashboard">Dashboard</router-link></li>
      <li class="nav-item"><router-link class="nav-link" active-class="active" to="/trekker/treks">Find treks</router-link></li>
      <li class="nav-item"><router-link class="nav-link" active-class="active" to="/trekker/bookings">My bookings</router-link></li>
      <li class="nav-item"><router-link class="nav-link" active-class="active" to="/trekker/history">History</router-link></li>
      <li class="nav-item"><router-link class="nav-link" active-class="active" to="/trekker/profile">Profile</router-link></li>
    </ul>`
};

const TrekkerDashboard = {
  components: { TrekkerNav },
  template: `
    <div>
      <trekker-nav></trekker-nav>
      <div v-if="d">
        <div class="row g-3 mb-4">
          <div class="col-6 col-md-3" v-for="(n, k) in d.counts" :key="k">
            <div class="card text-center p-3"><h3>{{ n }}</h3><div class="text-muted text-capitalize">{{ k }}</div></div>
          </div>
        </div>
        <h5>Recent bookings</h5>
        <table class="table">
          <thead><tr><th>Trek</th><th>Dates</th><th>Status</th><th>Payment</th></tr></thead>
          <tr v-for="b in d.bookings" :key="b.id">
            <td>{{ b.trek.title }}<div class="small text-muted">{{ b.trek.region }}</div></td>
            <td>{{ b.trek.start_date }} &rarr; {{ b.trek.end_date }}</td>
            <td>{{ b.status }}</td>
            <td>{{ b.payment_status }}</td>
          </tr>
          <tr v-if="!d.bookings.length"><td colspan="4" class="text-muted">No bookings yet. <router-link to="/trekker/treks">Find a trek</router-link>.</td></tr>
        </table>
      </div>
    </div>`,
  data() { return { d: null }; },
  async created() { this.d = await api('/trekker/dashboard'); }
};
