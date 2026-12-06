const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', component: LoginPage, meta: { guest: true } },
  { path: '/register', component: RegisterPage, meta: { guest: true } },
  { path: '/admin', redirect: '/admin/dashboard' },
  { path: '/admin/dashboard', component: AdminDashboard, meta: { role: 'admin' } },
  { path: '/admin/treks', component: AdminTreks, meta: { role: 'admin' } },
  { path: '/admin/treks/:id', component: AdminTrekForm, meta: { role: 'admin' } },
  { path: '/admin/staff', component: AdminStaff, meta: { role: 'admin' } },
  { path: '/admin/users', component: AdminUsers, meta: { role: 'admin' } },
  { path: '/admin/bookings', component: AdminBookings, meta: { role: 'admin' } },
  { path: '/admin/search', component: AdminSearch, meta: { role: 'admin' } },
  { path: '/staff', redirect: '/staff/dashboard' },
  { path: '/staff/dashboard', component: StaffDashboard, meta: { role: 'staff' } },
  { path: '/staff/treks', component: StaffTreks, meta: { role: 'staff' } },
  { path: '/staff/treks/:id', component: StaffTrek, meta: { role: 'staff' } },
  { path: '/staff/profile', component: StaffProfile, meta: { role: 'staff' } },
  { path: '/trekker', redirect: '/trekker/dashboard' },
  { path: '/trekker/dashboard', component: TrekkerDashboard, meta: { role: 'trekker' } },
  { path: '/trekker/treks', component: TrekkerTreks, meta: { role: 'trekker' } },
  { path: '/trekker/treks/:id', component: TrekkerTrek, meta: { role: 'trekker' } },
  { path: '/trekker/bookings', component: TrekkerBookings, meta: { role: 'trekker' } },
  { path: '/trekker/history', component: TrekkerHistory, meta: { role: 'trekker' } },
  { path: '/trekker/profile', component: TrekkerProfile, meta: { role: 'trekker' } },
];

const router = VueRouter.createRouter({ history: VueRouter.createWebHashHistory(), routes });

let currentUser;  // undefined = not checked yet, null = logged out

async function getUser() {
  if (currentUser === undefined) {
    try { currentUser = await api('/auth/me'); } catch { currentUser = null; }
  }
  return currentUser;
}

// Guard: guests go to /login, logged-in users go to their own role's area.
router.beforeEach(async (to) => {
  const user = await getUser();
  if (to.meta.role && !user) return '/login';
  if (to.meta.role && to.meta.role !== user.role) return '/' + user.role;
  if (to.meta.guest && user) return '/' + user.role;
});

const app = Vue.createApp({
  data() { return { user: null }; },
  watch: { user(u) { currentUser = u; } },
  async created() { this.user = await getUser(); },
  methods: {
    async logout() {
      await api('/auth/logout', 'POST');
      this.user = null;
      this.$router.push('/login');
    }
  },
  template: `
    <nav class="navbar navbar-dark site-nav">
      <div class="container">
        <span class="navbar-brand">Trailhead</span>
        <div v-if="user" class="text-white">
          {{ user.name }} &middot; {{ user.role }}
          <button class="btn btn-sm btn-outline-light ms-2" @click="logout">Log out</button>
        </div>
      </div>
    </nav>
    <div class="container mt-4"><router-view></router-view></div>`
});

app.use(router);
app.mount('#app');
