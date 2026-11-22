const AdminUsers = {
  components: { AdminNav },
  template: `
    <div>
      <admin-nav></admin-nav>
      <input v-model="q" @keyup.enter="load" class="form-control mb-3" placeholder="Search by name or ID">
      <table class="table">
        <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th></th></tr></thead>
        <tr v-for="u in users" :key="u.id">
          <td>{{ u.id }}</td><td>{{ u.full_name }}</td><td>{{ u.email }}</td><td>{{ u.phone }}</td>
          <td>{{ u.account_status }}</td>
          <td>
            <button class="btn btn-sm btn-outline-warning" @click="toggle(u)">
              {{ u.account_status === 'blacklisted' ? 'Reactivate' : 'Blacklist' }}
            </button>
          </td>
        </tr>
      </table>
    </div>`,
  data() { return { users: [], q: '' }; },
  created() { this.load(); },
  methods: {
    async load() { this.users = (await api('/admin/trekkers?q=' + encodeURIComponent(this.q))).trekkers; },
    async toggle(u) { await api(`/admin/trekkers/${u.id}/status`, 'POST'); this.load(); }
  }
};
