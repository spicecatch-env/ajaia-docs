import { useEffect, useMemo, useState } from "react";
import { ClipboardList, RefreshCcw } from "lucide-react";
import { TaskForm } from "./components/TaskForm";
import { TaskTable } from "./components/TaskTable";
import { taskApi } from "./services/api";
import type { Task, TaskPayload, TaskStatus } from "./types/task";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const stats = useMemo(() => {
    const completed = tasks.filter((task) => task.status === "completed").length;
    return {
      total: tasks.length,
      completed,
      open: tasks.length - completed
    };
  }, [tasks]);

  async function loadTasks() {
    setError(null);
    setIsLoading(true);
    try {
      setTasks(await taskApi.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load tasks");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadTasks();
  }, []);

  async function handleSubmit(payload: TaskPayload) {
    setError(null);
    try {
      if (editingTask) {
        const updated = await taskApi.update(editingTask.id, payload);
        setTasks((current) => current.map((task) => (task.id === updated.id ? updated : task)));
        setEditingTask(null);
        return;
      }

      const created = await taskApi.create(payload);
      setTasks((current) => [created, ...current]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save task");
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await taskApi.remove(id);
      setTasks((current) => current.filter((task) => task.id !== id));
      if (editingTask?.id === id) {
        setEditingTask(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete task");
    }
  }

  async function handleStatusChange(task: Task, status: TaskStatus) {
    setError(null);
    try {
      const updated = await taskApi.update(task.id, { status });
      setTasks((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update task");
    }
  }

  return (
    <main>
      <header className="app-header">
        <div>
          <span className="eyebrow">
            <ClipboardList size={18} />
            Task x
          </span>
          <h1>Keep the day moving.</h1>
        </div>
        <button className="secondary" onClick={loadTasks} disabled={isLoading}>
          <RefreshCcw size={18} />
          Refresh
        </button>
      </header>

      <section className="stats" aria-label="Task summary">
        <div>
          <span>Total</span>
          <strong>{stats.total}</strong>
        </div>
        <div>
          <span>Open</span>
          <strong>{stats.open}</strong>
        </div>
        <div>
          <span>Done</span>
          <strong>{stats.completed}</strong>
        </div>
      </section>

      {error && <div className="alert">{error}</div>}

      <section className="workspace">
        <TaskForm editingTask={editingTask} onSubmit={handleSubmit} onCancelEdit={() => setEditingTask(null)} />
        {isLoading ? (
          <div className="empty-state">Loading tasks...</div>
        ) : (
          <TaskTable tasks={tasks} onEdit={setEditingTask} onDelete={handleDelete} onStatusChange={handleStatusChange} />
        )}
      </section>
    </main>
  );
}
