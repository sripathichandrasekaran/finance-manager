import axios from "../../services/api.js";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

const emptyStats = {
  total: 0, filtered: 0, queued: 0, ready: 0, agent_running: 0,
  sent: 0, applied: 0, interview: 0, offer: 0, rejected: 0,
  skipped: 0, failed: 0, response_rate: 0, sent_today: 0,
};

const initialState = {
  settings: null,
  settingsLoading: false,
  saving: false,
  items: [],
  total: 0,
  stats: emptyStats,
  loading: false,
  running: false,
  draftingId: null,
  busyId: null,
  error: null,
};

function fail(err, fallback) {
  return err.response?.data?.detail || fallback;
}

export const fetchJobBotSettings = createAsyncThunk("jobBot/fetchSettings", async () => {
  const { data } = await axios.get("/job-bot/settings");
  return data;
});

export const updateJobBotSettings = createAsyncThunk(
  "jobBot/updateSettings",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await axios.put("/job-bot/settings", payload);
      return data;
    } catch (err) {
      return rejectWithValue(fail(err, "Could not save settings"));
    }
  }
);

export const uploadJobBotResume = createAsyncThunk(
  "jobBot/uploadResume",
  async ({ filename, content_base64 }, { rejectWithValue }) => {
    try {
      const { data } = await axios.post("/job-bot/resume", { filename, content_base64 });
      return data;
    } catch (err) {
      return rejectWithValue(fail(err, "Resume upload failed"));
    }
  }
);

export const fetchJobApplications = createAsyncThunk(
  "jobBot/fetchApplications",
  async (params = {}) => {
    const { data, headers } = await axios.get("/job-bot/applications", { params });
    return { data, total: Number(headers["x-total-count"] || data.length) };
  }
);

export const fetchJobBotStats = createAsyncThunk("jobBot/stats", async () => {
  const { data } = await axios.get("/job-bot/stats");
  return data;
});

export const runJobBot = createAsyncThunk(
  "jobBot/run",
  async (payload = {}, { rejectWithValue }) => {
    try {
      const { data } = await axios.post("/job-bot/run", payload);
      return data;
    } catch (err) {
      return rejectWithValue(fail(err, "Job Bot run failed"));
    }
  }
);

export const draftJobApplication = createAsyncThunk(
  "jobBot/draft",
  async ({ id, force = false }, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(`/job-bot/applications/${id}/draft`, null, {
        params: force ? { force: true } : {},
      });
      return data;
    } catch (err) {
      return rejectWithValue(fail(err, "Could not write a cover letter"));
    }
  }
);

export const createJobApplication = createAsyncThunk(
  "jobBot/create",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await axios.post("/job-bot/applications", payload);
      return data;
    } catch (err) {
      return rejectWithValue(fail(err, "Could not add that job"));
    }
  }
);

export const updateJobApplication = createAsyncThunk(
  "jobBot/updateApplication",
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      const { data } = await axios.patch(`/job-bot/applications/${id}`, payload);
      return data;
    } catch (err) {
      return rejectWithValue(fail(err, "Update failed"));
    }
  }
);

export const markJobApplied = createAsyncThunk(
  "jobBot/markApplied",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(`/job-bot/applications/${id}/mark-applied`);
      return data;
    } catch (err) {
      return rejectWithValue(fail(err, "Could not mark as applied"));
    }
  }
);

export const sendJobApplicationEmail = createAsyncThunk(
  "jobBot/sendEmail",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(`/job-bot/applications/${id}/send-email`);
      return data;
    } catch (err) {
      return rejectWithValue(fail(err, "Email send failed"));
    }
  }
);

export const startJobAgent = createAsyncThunk(
  "jobBot/startAgent",
  async ({ id, autoSubmit = false }, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(
        `/job-bot/applications/${id}/apply`,
        null,
        { params: { auto_submit: autoSubmit } }
      );
      return data;
    } catch (err) {
      return rejectWithValue(fail(err, "Could not start the browser agent"));
    }
  }
);

export const pollJobApplication = createAsyncThunk(
  "jobBot/poll",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(`/job-bot/applications/${id}/poll`);
      return data;
    } catch (err) {
      return rejectWithValue(fail(err, "Could not refresh the run"));
    }
  }
);

export const deleteJobApplication = createAsyncThunk("jobBot/delete", async (id) => {
  await axios.delete(`/job-bot/applications/${id}`);
  return id;
});

function replaceItem(state, item) {
  state.items = state.items.map((row) => (row.id === item.id ? item : row));
}

const jobBotSlice = createSlice({
  name: "jobBot",
  initialState,
  reducers: {
    clearJobBotError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchJobBotSettings.pending, (state) => { state.settingsLoading = true; })
      .addCase(fetchJobBotSettings.fulfilled, (state, action) => {
        state.settings = action.payload;
        state.settingsLoading = false;
      })
      .addCase(fetchJobBotSettings.rejected, (state) => { state.settingsLoading = false; })
      .addCase(updateJobBotSettings.pending, (state) => { state.saving = true; })
      .addCase(updateJobBotSettings.fulfilled, (state, action) => {
        state.settings = action.payload;
        state.saving = false;
      })
      .addCase(updateJobBotSettings.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(uploadJobBotResume.fulfilled, (state, action) => { state.settings = action.payload; })
      .addCase(uploadJobBotResume.rejected, (state, action) => { state.error = action.payload; })

      .addCase(fetchJobApplications.pending, (state) => { state.loading = true; })
      .addCase(fetchJobApplications.fulfilled, (state, action) => {
        state.items = action.payload.data;
        state.total = action.payload.total;
        state.loading = false;
      })
      .addCase(fetchJobApplications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchJobBotStats.fulfilled, (state, action) => { state.stats = action.payload; })

      .addCase(runJobBot.pending, (state) => { state.running = true; })
      .addCase(runJobBot.fulfilled, (state) => { state.running = false; })
      .addCase(runJobBot.rejected, (state, action) => {
        state.running = false;
        state.error = action.payload;
      })

      .addCase(draftJobApplication.pending, (state, action) => { state.draftingId = action.meta.arg.id; })
      .addCase(draftJobApplication.fulfilled, (state, action) => {
        state.draftingId = null;
        replaceItem(state, action.payload);
      })
      .addCase(draftJobApplication.rejected, (state, action) => {
        state.draftingId = null;
        state.error = action.payload;
      })

      .addCase(createJobApplication.fulfilled, (state, action) => {
        state.items = [action.payload, ...state.items];
        state.total += 1;
      })
      .addCase(createJobApplication.rejected, (state, action) => { state.error = action.payload; })

      .addCase(updateJobApplication.fulfilled, (state, action) => { replaceItem(state, action.payload); })
      .addCase(updateJobApplication.rejected, (state, action) => { state.error = action.payload; })

      .addCase(markJobApplied.fulfilled, (state, action) => { replaceItem(state, action.payload); })
      .addCase(markJobApplied.rejected, (state, action) => { state.error = action.payload; })

      .addCase(sendJobApplicationEmail.fulfilled, (state, action) => { replaceItem(state, action.payload); })
      .addCase(sendJobApplicationEmail.rejected, (state, action) => { state.error = action.payload; })

      .addCase(startJobAgent.fulfilled, (state, action) => { replaceItem(state, action.payload); })
      .addCase(startJobAgent.rejected, (state, action) => { state.error = action.payload; })

      .addCase(pollJobApplication.fulfilled, (state, action) => { replaceItem(state, action.payload); })
      .addCase(pollJobApplication.rejected, (state, action) => { state.error = action.payload; })

      .addCase(deleteJobApplication.fulfilled, (state, action) => {
        state.items = state.items.filter((row) => row.id !== action.payload);
        state.total = Math.max(0, state.total - 1);
      });
  },
});

export const { clearJobBotError } = jobBotSlice.actions;
export default jobBotSlice.reducer;
