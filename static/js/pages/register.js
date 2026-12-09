const RegisterPage = {
  template: `
    <div class="row justify-content-center mt-5">
      <div class="col-md-6 col-lg-4">
        <div class="card p-4 shadow-sm">
        <h4 class="mb-4 text-center">Create a trekker account</h4>
        <div v-if="error" class="alert alert-danger">{{ error }}</div>
        <form @submit.prevent="submit">
          <input v-model="form.full_name" class="form-control mb-3" placeholder="Full name" required>
          <input v-model="form.email" type="email" class="form-control mb-3" placeholder="Email" required>
          <input v-model="form.phone" class="form-control mb-3" placeholder="Phone">
          <input v-model="form.password" type="password" class="form-control mb-3" placeholder="Password" required>
          <button class="btn btn-primary w-100">Register</button>
        </form>
        <p class="mt-3 mb-0 text-center small">Already registered? <router-link to="/login">Log in</router-link></p>
        </div>
      </div>
    </div>`,
  data() { return { form: { full_name: '', email: '', phone: '', password: '' }, error: '' }; },
  methods: {
    async submit() {
      try {
        await api('/auth/register', 'POST', this.form);
        this.$router.push('/login');
      } catch (e) { this.error = e.message; }
    }
  }
};
