export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';
export type TaskView = 'inbox' | 'today' | 'upcoming' | 'completed' | 'project';

export interface SubTask {
    id: string;
    task: string;
    title: string;
    is_completed: boolean;
    position: number;
    created_at: string;
    updated_at: string;
}

export interface Task {
    id: string;
    number: number;
    identifier: string;
    project: string;
    assignee: ProjectMember | null;
    milestone: string | null;
    project_name: string;
    project_color: string;
    project_icon: ProjectIconName;
    title: string;
    description: string;
    completion_note: string;
    status: TaskStatus;
    priority: TaskPriority;
    due_date: string | null;
    due_time: string | null;
    position: number;
    completed_at: string | null;
    deleted_at: string | null;
    subtasks: SubTask[];
    subtasks_count: number;
    completed_subtasks_count: number;
    created_at: string;
    updated_at: string;
}

export interface TaskFilters {
    hide_completed?: boolean;
    project?: string;
    due_date?: string;
    due_date_after?: string;
    due_date_before?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    search?: string;
    ordering?: string;
}

export type TaskInput = Pick<
    Task,
    | 'project'
    | 'title'
    | 'description'
    | 'completion_note'
    | 'priority'
    | 'status'
    | 'due_date'
    | 'due_time'
> & { assignee_id?: string | null };
export type CreateTask = TaskInput & {
    subtasks: { title: string; position: number; is_completed?: boolean }[];
};
import type { ProjectIconName, ProjectMember } from '@/app/projects/types';
