import { CheckCircle2, Pencil, Trash2 } from "lucide-react";
import type { Task, TaskStatus } from "../types/task";

interface TaskTableProps {
  tasks: Task[];
  onEdit: (task: Task) => void;
  onDelete: (id: string) => Promise<void>;
  onStatusChange: (task: Task, status: TaskStatus) => Promise<void>;
}

const statusLabels: Record<TaskStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed"
};

export function TaskTable({ tasks, onEdit, onDelete, onStatusChange }: TaskTableProps) {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <CheckCircle2 size={32} />
        <p>No tasks yet.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Task</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Due</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td>
                <strong>{task.title}</strong>
                {task.description && <p>{task.description}</p>}
              </td>
              <td>
                <select
                  className="compact-select"
                  value={task.status}
                  onChange={(event) => onStatusChange(task, event.target.value as TaskStatus)}
                >
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <span className={`priority priority-${task.priority}`}>{task.priority}</span>
              </td>
              <td>{task.due_date || "No date"}</td>
              <td>
                <div className="icon-actions">
                  <button aria-label={`Edit ${task.title}`} className="icon-button" onClick={() => onEdit(task)}>
                    <Pencil size={16} />
                  </button>
                  <button aria-label={`Delete ${task.title}`} className="icon-button danger" onClick={() => onDelete(task.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
