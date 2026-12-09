// Shared admin tab bar, used at the top of every admin page.
const AdminNav = {
  template: `
    <ul class="nav nav-tabs mb-3">
      <li class="nav-item" v-for="l in links" :key="l.to">
        <router-link class="nav-link" active-class="active" :to="l.to">{{ l.label }}</router-link>
      </li>
    </ul>`,
  data() {
    return { links: [
      { to: '/admin/dashboard', label: 'Dashboard' }, { to: '/admin/treks', label: 'Treks' },
      { to: '/admin/staff', label: 'Staff' }, { to: '/admin/users', label: 'Trekkers' },
      { to: '/admin/bookings', label: 'Bookings' }, { to: '/admin/search', label: 'Search' },
    ] };
  }
};

const AdminDashboard = {
  components: { AdminNav },
  template: `
    <div>
      <admin-nav></admin-nav>
      <div v-if="d">
        <div class="row g-3 mb-4">
          <div class="col-6 col-md-3" v-for="(n, k) in d.counts" :key="k">
            <div class="card text-center p-3"><h3>{{ n }}</h3><div class="text-muted text-capitalize">{{ k }}</div></div>
          </div>
        </div>
        <p v-if="d.unassigned" class="alert alert-warning">{{ d.unassigned }} trek(s) have no guide assigned.</p>
        <div class="row g-4">
          <div class="col-md-6">
            <div class="card p-3 h-100">
              <h5>Popular treks</h5>
              <div class="bar-chart">
                <div v-for="t in d.popular_treks" :key="t.title" class="bar-col" :title="t.title">
                  <small>{{ t.bookings }}</small>
                  <div class="bar" :style="{ height: pct(t.bookings) * 1.2 + 'px' }"></div>
                  <small class="text-muted text-truncate w-100">{{ t.title }}</small>
                </div>
              </div>
            </div>
          </div>
          <div class="col-md-6">
            <div class="card p-3 h-100">
              <h5>Bookings by status</h5>
              <table class="table table-sm table-bordered mb-0">
                <tr v-for="(n, s) in d.bookings_by_status" :key="s"><td>{{ s }}</td><td class="text-center">{{ n }}</td></tr>
              </table>
            </div>
          </div>
          <div class="col-12">
            <div class="card p-3">
              <h5>Recent bookings</h5>
              <table class="table table-sm table-bordered mb-0">
                <thead><tr><th>Trekker</th><th>Trek</th><th>Status</th></tr></thead>
                <tr v-for="b in d.recent_bookings" :key="b.id"><td>{{ b.trekker }}</td><td>{{ b.trek }}</td><td>{{ b.status }}</td></tr>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>`,
  data() { return { d: null }; },
  async created() { this.d = await api('/admin/dashboard'); },
  methods: {
    pct(n) { return Math.round(100 * n / Math.max(1, ...this.d.popular_treks.map(t => t.bookings))); }
  }
};
