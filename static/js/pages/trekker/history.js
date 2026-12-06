const TrekkerHistory = {
  components: { TrekkerNav },
  template: `
    <div>
      <trekker-nav></trekker-nav>
      <div class="d-flex justify-content-end align-items-center gap-2 mb-2">
        <span class="small text-muted">{{ exportMsg }}</span>
        <a v-if="downloadUrl" class="btn btn-sm btn-success" :href="downloadUrl">Download CSV</a>
        <button class="btn btn-sm btn-outline-primary" :disabled="exporting" @click="exportCsv">
          {{ exporting ? 'Exporting...' : 'Export CSV' }}
        </button>
      </div>
      <table class="table">
        <thead><tr><th>Trek</th><th>Dates</th><th>Booked on</th><th>Status</th></tr></thead>
        <tr v-for="b in bookings" :key="b.id">
          <td>{{ b.trek.title }}<div class="small text-muted">{{ b.trek.region }}</div></td>
          <td>{{ b.trek.start_date }} &rarr; {{ b.trek.end_date }}</td>
          <td>{{ b.booked_on.slice(0, 10) }}</td>
          <td><span class="badge" :class="b.status === 'Completed' ? 'bg-success' : 'bg-secondary'">{{ b.status }}</span></td>
        </tr>
        <tr v-if="!bookings.length"><td colspan="4" class="text-muted">No past treks yet.</td></tr>
      </table>
    </div>`,
  data() { return { bookings: [], exporting: false, exportMsg: '', downloadUrl: '' }; },
  async created() { this.bookings = (await api('/trekker/history')).bookings; },
  methods: {
    async exportCsv() {
      this.exporting = true; this.downloadUrl = ''; this.exportMsg = 'Export started...';
      try {
        const { task_id } = await api('/trekker/export', 'POST');
        for (let i = 0; i < 30; i++) {
          await new Promise(r => setTimeout(r, 1000));
          const res = await api(`/trekker/export/${task_id}`);
          if (res.state === 'SUCCESS') {
            this.downloadUrl = `/trekker/export/${task_id}?download=1`;
            this.exportMsg = 'Export ready.';
            return;
          }
        }
        this.exportMsg = 'Still running, you will be notified when done.';
      } catch (e) {
        this.exportMsg = e.message;
      } finally {
        this.exporting = false;
      }
    }
  }
};
