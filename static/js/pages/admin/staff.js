const AdminStaff = {
  components: { AdminNav },
  template: `
    <div>
      <admin-nav></admin-nav>
      <h5>Add staff</h5>
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <form @submit.prevent="add" class="row g-2 mb-4">
        <div class="col-md-4"><input v-model="f.full_name" class="form-control" placeholder="Full name" required></div>
        <div class="col-md-4"><input v-model="f.email" type="email" class="form-control" placeholder="Email" required></div>
        <div class="col-md-4"><input v-model="f.password" type="password" class="form-control" placeholder="Password" required></div>
        <div class="col-md-3"><input v-model="f.phone" class="form-control" placeholder="Phone"></div>
        <div class="col-md-2"><input v-model.number="f.experience_years" type="number" min="0" class="form-control" placeholder="Years"></div>
        <div class="col-md-3"><input v-model="f.specialisation" class="form-control" placeholder="Specialisation"></div>
        <div class="col-md-2"><input v-model="f.base_region" class="form-control" placeholder="Base region"></div>
        <div class="col-md-2"><button class="btn btn-primary w-100">Add</button></div>
      </form>
      <input v-model="q" @keyup.enter="load" @input="q || load()" class="form-control mb-3" placeholder="Search by name or ID">
      <table class="table table-bordered">
        <thead><tr><th class="text-center">ID</th><th>Name</th><th>Email</th><th>Specialisation</th><th>Status</th><th></th></tr></thead>
        <tr v-for="s in staff" :key="s.id">
          <td class="text-center">{{ s.id }}</td><td>{{ s.full_name }}</td><td>{{ s.email }}</td>
          <td>{{ s.specialisation }}</td><td>{{ s.account_status }}</td>
          <td class="text-nowrap">
            <button class="btn btn-sm btn-outline-warning" @click="toggle(s)">
              {{ s.account_status === 'blacklisted' ? 'Reactivate' : 'Blacklist' }}
            </button>
            <button class="btn btn-sm btn-outline-danger ms-2" @click="remove(s)">Remove</button>
          </td>
        </tr>
        <tr v-if="!staff.length"><td colspan="6" class="text-center text-muted">No staff found.</td></tr>
      </table>
    </div>`,
  data() { return { staff: [], q: '', f: {}, error: '' }; },
  created() { this.load(); },
  methods: {
    async load() { this.staff = (await api('/admin/staff?q=' + encodeURIComponent(this.q))).staff; },
    async add() {
      try { await api('/admin/staff', 'POST', this.f); this.f = {}; this.error = ''; this.load(); }
      catch (e) { this.error = e.message; }
    },
    async toggle(s) { await api(`/admin/staff/${s.id}/status`, 'POST'); this.load(); },
    async remove(s) {
      if (!confirm(`Remove ${s.full_name}? Their treks will be unassigned.`)) return;
      await api(`/admin/staff/${s.id}`, 'DELETE');
      this.load();
    }
  }
};
