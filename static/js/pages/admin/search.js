const AdminSearch = {
  components: { AdminNav },
  template: `
    <div>
      <admin-nav></admin-nav>
      <input v-model="q" @keyup.enter="search" @input="q || (r = null)" class="form-control mb-3" placeholder="Search treks (name or location), staff and trekkers by name or ID">
      <div v-if="r && !r.treks.length && !r.staff.length && !r.trekkers.length" class="alert alert-light border">
        No results for "{{ searched }}".
      </div>
      <div v-else-if="r" class="row g-3">
        <div class="col-md-4" v-for="(items, label) in { Treks: r.treks, Staff: r.staff, Trekkers: r.trekkers }" :key="label">
          <div class="card">
            <div class="card-header">{{ label }} ({{ items.length }})</div>
            <ul class="list-group list-group-flush">
              <li class="list-group-item" v-for="i in items" :key="i.id">
                <router-link v-if="label === 'Treks'" :to="'/admin/treks/' + i.id">{{ i.title }}</router-link>
                <span v-else>#{{ i.id }} {{ i.full_name }}</span>
                <div class="small text-muted">{{ label === 'Treks' ? i.region + ' · ' + i.status : i.account_status }}</div>
              </li>
              <li v-if="!items.length" class="list-group-item text-muted">No matches</li>
            </ul>
          </div>
        </div>
      </div>
    </div>`,
  data() { return { q: '', r: null, searched: '' }; },
  methods: {
    async search() { this.searched = this.q; this.r = await api('/admin/search?q=' + encodeURIComponent(this.q)); }
  }
};
