// Shared staff tab bar.
const StaffNav = {
  template: `
    <ul class="nav nav-tabs mb-3">
      <li class="nav-item"><router-link class="nav-link" active-class="active" to="/staff/dashboard">Dashboard</router-link></li>
      <li class="nav-item"><router-link class="nav-link" active-class="active" to="/staff/treks">My treks</router-link></li>
      <li class="nav-item"><router-link class="nav-link" active-class="active" to="/staff/profile">Profile</router-link></li>
    </ul>`
};

// Reused by the dashboard and the full trek list.
const StaffTrekTable = {
  props: ['treks'],
  template: `
    <table class="table">
      <thead><tr><th>Trek</th><th>Dates</th><th>Booked</th><th>Open seats</th><th>Status</th><th></th></tr></thead>
      <tr v-for="t in treks" :key="t.id">
        <td>{{ t.title }}<div class="small text-muted">{{ t.region }} &middot; {{ t.difficulty }}</div></td>
        <td>{{ t.start_date }} &rarr; {{ t.end_date }}</td>
        <td>{{ t.seats_taken }}/{{ t.total_slots }}</td>
        <td>{{ t.available_slots }}</td>
        <td>{{ t.status }}</td>
        <td><router-link :to="'/staff/treks/' + t.id" class="btn btn-sm btn-outline-primary">Manage</router-link></td>
      </tr>
      <tr v-if="!treks.length"><td colspan="6" class="text-muted">No treks assigned yet.</td></tr>
    </table>`
};

const StaffDashboard = {
  components: { StaffNav, StaffTrekTable },
  template: `
    <div>
      <staff-nav></staff-nav>
      <div v-if="d">
        <div class="row g-3 mb-4">
          <div class="col-6 col-md-3" v-for="(n, k) in d.counts" :key="k">
            <div class="card text-center p-3"><h3>{{ n }}</h3><div class="text-muted text-capitalize">{{ k }}</div></div>
          </div>
        </div>
        <h5>Upcoming treks</h5>
        <staff-trek-table :treks="d.treks"></staff-trek-table>
      </div>
    </div>`,
  data() { return { d: null }; },
  async created() { this.d = await api('/staff/dashboard'); }
};

const StaffTreks = {
  components: { StaffNav, StaffTrekTable },
  template: `<div><staff-nav></staff-nav><staff-trek-table :treks="treks"></staff-trek-table></div>`,
  data() { return { treks: [] }; },
  async created() { this.treks = (await api('/staff/treks')).treks; }
};
