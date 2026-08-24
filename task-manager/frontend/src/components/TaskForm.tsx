import { FormEvent, useEffect, useState } from "react";
import { Plus, Save, X } from "lucide-react";
import type { Task, TaskPayload, TaskPriority, TaskStatus } from "../types/task";

interface TaskFormProps {
  editingTask: Task | null;
  onSubmit: (payload: TaskPayload) => Promise<void>;
  onCancelEdit: () => void;
}

const defaultPayload: TaskPayload = {
  title: "",
  description: "",
  status: "pending",
  priority: "medium",
  due_date: ""
};

export function TaskForm({ editingTask, onSubmit, onCancelEdit }: TaskFormProps) {
  const [payload, setPayload] = useState<TaskPayload>(defaultPayload);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingTask) {
      setPayload({
        title: editingTask.title,
        description: editingTask.description ?? "",
        status: editingTask.status,
        priority: editingTask.priority,
        due_date: editingTask.due_date ?? ""
      });
      return;
    }

    setPayload(defaultPayload);
  }, [editingTask]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      await onSubmit({
        ...payload,
        title: payload.title.trim(),
        description: payload.description?.trim() || undefined,
        due_date: payload.due_date || undefined
      });
      if (!editingTask) {
        setPayload(defaultPayload);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label>
          <span>Title</span>
          <input
            required
            maxLength={120}
            value={payload.title}
            onChange={(event) => setPayload({ ...payload, title: event.target.value })}
            placeholder="Plan sprint review"
          />
        </label>

        <label>
          <span>Due date</span>
          <input
            type="date"
            value={payload.due_date ?? ""}
            onChange={(event) => setPayload({ ...payload, due_date: event.target.value })}
          />
        </label>

        <label>
          <span>Status</span>
          <select
            value={payload.status}
            onChange={(event) => setPayload({ ...payload, status: event.target.value as TaskStatus })}
          >
            <option value="pending">Pending</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
        </label>

        <label>
          <span>Priority</span>
          <select
            value={payload.priority}
            onChange={(event) => setPayload({ ...payload, priority: event.target.value as TaskPriority })}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
      </div>

      <label>
        <span>Description</span>
        <textarea
          rows={3}
          maxLength={500}
          value={payload.description ?? ""}
          onChange={(event) => setPayload({ ...payload, description: event.target.value })}
          placeholder="Add the details that make this task clear."
        />
      </label>

      <div className="form-actions">
        <button type="submit" disabled={isSubmitting}>
          {editingTask ? <Save size={18} /> : <Plus size={18} />}
          {editingTask ? "Save task" : "Add task"}
        </button>
        {editingTask && (
          <button className="secondary" type="button" onClick={onCancelEdit}>
            <X size={18} />
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
