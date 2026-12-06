const TrekkerProfile = {
  components: { TrekkerNav },
  template: `
    <div>
      <trekker-nav></trekker-nav>
      <div v-if="msg" class="alert alert-success">{{ msg }}</div>
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <form @submit.prevent="save" class="row g-2">
        <div class="col-md-6"><label class="form-label">Name</label><input v-model="f.full_name" class="form-control" required></div>
        <div class="col-md-6"><label class="form-label">Email</label><input :value="f.email" class="form-control" disabled></div>
        <div class="col-md-6"><label class="form-label">Phone</label><input v-model="f.phone" class="form-control"></div>
        <div class="col-md-6"><label class="form-label">New password (optional)</label><input v-model="f.new_password" type="password" class="form-control"></div>
        <div class="col-12"><button class="btn btn-primary">Save profile</button></div>
      </form>
    </div>`,
  data() { return { f: {}, msg: '', error: '' }; },
  async created() { this.f = await api('/trekker/profile'); },
  methods: {
    async save() {
      this.msg = this.error = '';
      try {
        this.f = await api('/trekker/profile', 'PUT', this.f);
        this.msg = 'Profile saved.';
      } catch (e) { this.error = e.message; }
    }
  }
};
