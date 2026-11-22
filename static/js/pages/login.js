const LoginPage = {
  template: `
    <div class="row justify-content-center">
      <div class="col-md-5">
        <h3 class="mb-3">Log in</h3>
        <div v-if="error" class="alert alert-danger">{{ error }}</div>
        <form @submit.prevent="submit">
          <input v-model="email" type="email" class="form-control mb-2" placeholder="Email" required>
          <input v-model="password" type="password" class="form-control mb-3" placeholder="Password" required>
          <button class="btn btn-primary w-100">Log in</button>
        </form>
        <p class="mt-3">No account? <router-link to="/register">Register</router-link></p>
      </div>
    </div>`,
  data() { return { email: '', password: '', error: '' }; },
  methods: {
    async submit() {
      try {
        const user = await api('/auth/login', 'POST', { email: this.email, password: this.password });
        this.$root.user = user;
        this.$router.push('/' + user.role);
      } catch (e) { this.error = e.message; }
    }
  }
};
