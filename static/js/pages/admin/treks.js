const AdminTreks = {
  components: { AdminNav },
  template: `
    <div>
      <admin-nav></admin-nav>
      <div class="d-flex mb-3">
        <input v-model="q" @keyup.enter="load" @input="q || load()" class="form-control me-2" placeholder="Search by title, location or ID">
        <router-link to="/admin/treks/new" class="btn btn-primary text-nowrap">New trek</router-link>
      </div>
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <table class="table table-bordered">
        <thead><tr><th>Trek</th><th>Dates</th><th>Seats</th><th>Status</th><th>Guide</th><th></th></tr></thead>
        <tr v-for="t in treks" :key="t.id">
          <td>{{ t.title }}<div class="small text-muted">{{ t.region }} &middot; {{ t.difficulty }}</div></td>
          <td>{{ t.start_date }} &rarr; {{ t.end_date }}</td>
          <td>{{ t.seats_taken }}/{{ t.total_slots }}</td>
          <td>{{ t.status }}</td>
          <td>
            <select class="form-select form-select-sm" :value="t.guide_id || ''" @change="assign(t, $event.target.value)">
              <option value="">None</option>
              <option v-for="g in guides" :key="g.id" :value="g.id">{{ g.full_name }}</option>
            </select>
          </td>
          <td class="text-nowrap">
            <router-link :to="'/admin/treks/' + t.id" class="btn btn-sm btn-outline-secondary">Edit</router-link>
            <button class="btn btn-sm btn-outline-danger ms-1" @click="remove(t)">Delete</button>
          </td>
        </tr>
        <tr v-if="!treks.length"><td colspan="6" class="text-center text-muted">No treks found.</td></tr>
      </table>
    </div>`,
  data() { return { treks: [], guides: [], q: '', error: '' }; },
  created() { this.load(); },
  methods: {
    async load() {
      const d = await api('/admin/treks?q=' + encodeURIComponent(this.q));
      this.treks = d.treks; this.guides = d.guides;
    },
    async assign(t, guideId) {
      try { await api(`/admin/treks/${t.id}/assign`, 'POST', { guide_id: guideId || null }); this.load(); }
      catch (e) { this.error = e.message; }
    },
    async remove(t) {
      if (!confirm(`Delete "${t.title}" and its bookings?`)) return;
      await api(`/admin/treks/${t.id}`, 'DELETE');
      this.load();
    }
  }
};

// Create (/admin/treks/new) or edit (/admin/treks/:id).
const AdminTrekForm = {
  components: { AdminNav },
  template: `
    <div>
      <admin-nav></admin-nav>
      <h4>{{ isNew ? 'New trek' : 'Edit trek' }}</h4>
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <form @submit.prevent="save" class="row g-2">
        <div class="col-md-6"><input v-model="f.title" class="form-control" placeholder="Title" required></div>
        <div class="col-md-6"><input v-model="f.region" class="form-control" placeholder="Region" required></div>
        <div class="col-md-4">
          <select v-model="f.difficulty" class="form-select" required>
            <option v-for="d in difficulties" :key="d">{{ d }}</option>
          </select>
        </div>
        <div class="col-md-4"><input v-model="f.start_date" type="date" class="form-control" required></div>
        <div class="col-md-4"><input v-model="f.end_date" type="date" class="form-control" required></div>
        <div class="col-md-4"><input v-model.number="f.total_slots" type="number" min="1" class="form-control" placeholder="Total slots" required></div>
        <div class="col-md-4" v-if="!isNew">
          <select v-model="f.status" class="form-select"><option v-for="s in statuses" :key="s">{{ s }}</option></select>
        </div>
        <div class="col-12"><input v-model="f.photo_url" class="form-control" placeholder="Photo URL"></div>
        <div class="col-12"><textarea v-model="f.summary" class="form-control" rows="3" placeholder="Summary"></textarea></div>
        <div class="col-12">
          <button class="btn btn-primary">Save</button>
          <router-link to="/admin/treks" class="btn btn-link">Cancel</router-link>
        </div>
      </form>
    </div>`,
  data() { return { f: {}, difficulties: [], statuses: [], error: '' }; },
  computed: { isNew() { return this.$route.params.id === 'new'; } },
  async created() {
    const d = await api('/admin/treks');
    this.difficulties = d.difficulties; this.statuses = d.statuses;
    if (!this.isNew) this.f = await api('/admin/treks/' + this.$route.params.id);
  },
  methods: {
    async save() {
      try {
        if (this.isNew) await api('/admin/treks', 'POST', this.f);
        else await api('/admin/treks/' + this.f.id, 'PUT', this.f);
        this.$router.push('/admin/treks');
      } catch (e) { this.error = e.message; }
    }
  }
};
