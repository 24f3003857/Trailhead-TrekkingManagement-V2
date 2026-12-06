// Search + filters list.
const TrekkerTreks = {
  components: { TrekkerNav },
  template: `
    <div>
      <trekker-nav></trekker-nav>
      <form @submit.prevent="load" class="row g-2 mb-3">
        <div class="col-md-3"><input v-model="f.q" class="form-control" placeholder="Trek name"></div>
        <div class="col-md-3"><input v-model="f.region" class="form-control" placeholder="Region"></div>
        <div class="col-md-2">
          <select v-model="f.difficulty" class="form-select">
            <option value="">Any difficulty</option>
            <option v-for="d in difficulties" :key="d">{{ d }}</option>
          </select>
        </div>
        <div class="col-md-2"><input v-model="f.max_days" type="number" min="1" class="form-control" placeholder="Max days"></div>
        <div class="col-md-2"><button class="btn btn-primary w-100">Search</button></div>
      </form>
      <table class="table">
        <thead><tr><th>Trek</th><th>Dates</th><th>Days</th><th>Seats left</th><th>Status</th><th></th></tr></thead>
        <tr v-for="t in treks" :key="t.id">
          <td>{{ t.title }}<div class="small text-muted">{{ t.region }} &middot; {{ t.difficulty }}</div></td>
          <td>{{ t.start_date }} &rarr; {{ t.end_date }}</td>
          <td>{{ t.duration_days }}</td>
          <td>{{ t.available_slots }}/{{ t.total_slots }}</td>
          <td>{{ t.status }}</td>
          <td><router-link :to="'/trekker/treks/' + t.id" class="btn btn-sm btn-outline-primary">View</router-link></td>
        </tr>
        <tr v-if="!treks.length"><td colspan="6" class="text-muted">No treks match your filters.</td></tr>
      </table>
    </div>`,
  data() { return { f: { q: '', region: '', difficulty: '', max_days: '' }, treks: [], difficulties: [] }; },
  created() { this.load(); },
  methods: {
    async load() {
      const d = await api('/trekker/treks?' + new URLSearchParams(this.f));
      this.treks = d.treks;
      this.difficulties = d.difficulties;
    }
  }
};

// Trek detail + book.
const TrekkerTrek = {
  components: { TrekkerNav },
  template: `
    <div>
      <trekker-nav></trekker-nav>
      <div v-if="msg" class="alert alert-success">{{ msg }}</div>
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <div v-if="t" class="card p-3">
        <img v-if="t.photo_url" :src="t.photo_url" class="img-fluid mb-3" style="max-height: 260px; object-fit: cover">
        <h4>{{ t.title }}</h4>
        <p class="text-muted">{{ t.region }} &middot; {{ t.difficulty }} &middot; {{ t.duration_days }} days</p>
        <p>{{ t.summary }}</p>
        <p>
          <strong>Dates:</strong> {{ t.start_date }} &rarr; {{ t.end_date }}<br>
          <strong>Guide:</strong> {{ t.guide_name || 'To be assigned' }}<br>
          <strong>Seats left:</strong> {{ t.available_slots }}/{{ t.total_slots }}<br>
          <strong>Status:</strong> {{ t.status }}
        </p>
        <div v-if="bookingId" class="text-success">You have booked this trek. <router-link to="/trekker/bookings">See my bookings</router-link></div>
        <button v-else-if="t.status === 'Open' && t.available_slots > 0" class="btn btn-primary" @click="book">Book a seat</button>
        <div v-else class="text-muted">Not open for booking right now.</div>
      </div>
    </div>`,
  data() { return { t: null, bookingId: null, msg: '', error: '' }; },
  created() { this.load(); },
  methods: {
    async load() {
      const d = await api('/trekker/treks/' + this.$route.params.id);
      this.t = d.trek;
      this.bookingId = d.booking_id;
    },
    async book() {
      this.msg = this.error = '';
      try {
        await api('/trekker/treks/' + this.t.id + '/book', 'POST');
        this.msg = 'Booked! Your seat is confirmed.';
        await this.load();
      } catch (e) { this.error = e.message; }
    }
  }
};
