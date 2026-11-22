const RegisterPage = {
  template: `
    <div class="row justify-content-center">
      <div class="col-md-5">
        <h3 class="mb-3">Create a trekker account</h3>
        <div v-if="error" class="alert alert-danger">{{ error }}</div>
        <form @submit.prevent="submit">
          <input v-model="form.full_name" class="form-control mb-2" placeholder="Full name" required>
          <input v-model="form.email" type="email" class="form-control mb-2" placeholder="Email" required>
          <input v-model="form.phone" class="form-control mb-2" placeholder="Phone">
          <input v-model="form.password" type="password" class="form-control mb-3" placeholder="Password" required>
          <button class="btn btn-primary w-100">Register</button>
        </form>
        <p class="mt-3">Already registered? <router-link to="/login">Log in</router-link></p>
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
