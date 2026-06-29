export default function NewEventPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Create Event</h1>
        <p className="text-white/60">Add event details and upload a poster image.</p>
      </div>

      <form className="grid gap-4 rounded-2xl border border-white/10 bg-white/5 p-6">
        <input name="title" placeholder="Event title" className="rounded-xl bg-slate-900 px-4 py-3 outline-none" />
        <textarea name="description" placeholder="Description" className="min-h-32 rounded-xl bg-slate-900 px-4 py-3 outline-none" />
        <input name="date" type="datetime-local" className="rounded-xl bg-slate-900 px-4 py-3 outline-none" />
        <input name="location" placeholder="Location" className="rounded-xl bg-slate-900 px-4 py-3 outline-none" />
        <input name="price" type="number" step="0.01" placeholder="Price" className="rounded-xl bg-slate-900 px-4 py-3 outline-none" />
        <input name="capacity" type="number" placeholder="Capacity" className="rounded-xl bg-slate-900 px-4 py-3 outline-none" />
        <input name="poster" type="file" accept="image/*" className="rounded-xl bg-slate-900 px-4 py-3 outline-none" />
        <button type="submit" className="rounded-xl bg-white px-4 py-3 font-medium text-slate-950">
          Save Event
        </button>
      </form>
    </div>
  );
}