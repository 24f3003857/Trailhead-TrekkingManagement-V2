const StaffProfile = {
  components: { StaffNav },
  template: `
    <div>
      <staff-nav></staff-nav>
      <div v-if="msg" class="alert alert-success">{{ msg }}</div>
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <form @submit.prevent="save" class="row g-2">
        <div class="col-md-6"><label class="form-label">Name</label><input v-model="f.full_name" class="form-control" required></div>
        <div class="col-md-6"><label class="form-label">Email</label><input :value="f.email" class="form-control" disabled></div>
        <div class="col-md-4"><label class="form-label">Phone</label><input v-model="f.phone" class="form-control"></div>
        <div class="col-md-4"><label class="form-label">Experience (years)</label><input v-model.number="f.experience_years" type="number" min="0" class="form-control"></div>
        <div class="col-md-4"><label class="form-label">Base region</label><input v-model="f.base_region" class="form-control"></div>
        <div class="col-12"><label class="form-label">Specialisation</label><input v-model="f.specialisation" class="form-control"></div>
        <div class="col-12"><label class="form-label">Bio</label><textarea v-model="f.bio" class="form-control" rows="3"></textarea></div>
        <div class="col-md-6"><label class="form-label">New password (optional)</label><input v-model="f.new_password" type="password" class="form-control"></div>
        <div class="col-12"><button class="btn btn-primary">Save profile</button></div>
      </form>
    </div>`,
  data() { return { f: {}, msg: '', error: '' }; },
  async created() { this.f = await api('/staff/profile'); },
  methods: {
    async save() {
      this.msg = this.error = '';
      try {
        this.f = await api('/staff/profile', 'PUT', this.f);
        this.msg = 'Profile saved.';
      } catch (e) { this.error = e.message; }
    }
  }
};
