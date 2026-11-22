const AdminSearch = {
  components: { AdminNav },
  template: `
    <div>
      <admin-nav></admin-nav>
      <input v-model="q" @keyup.enter="search" class="form-control mb-3" placeholder="Search treks, staff and trekkers by name or ID">
      <div v-if="r">
        <h5>Treks ({{ r.treks.length }})</h5>
        <ul><li v-for="t in r.treks" :key="t.id">
          <router-link :to="'/admin/treks/' + t.id">{{ t.title }}</router-link> &middot; {{ t.status }}
        </li></ul>
        <h5>Staff ({{ r.staff.length }})</h5>
        <ul><li v-for="s in r.staff" :key="s.id">#{{ s.id }} {{ s.full_name }} &middot; {{ s.account_status }}</li></ul>
        <h5>Trekkers ({{ r.trekkers.length }})</h5>
        <ul><li v-for="u in r.trekkers" :key="u.id">#{{ u.id }} {{ u.full_name }} &middot; {{ u.account_status }}</li></ul>
      </div>
    </div>`,
  data() { return { q: '', r: null }; },
  methods: {
    async search() { this.r = await api('/admin/search?q=' + encodeURIComponent(this.q)); }
  }
};
