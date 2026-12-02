export type ProjectIconName =
    | 'hash'
    | 'folder'
    | 'briefcase'
    | 'code'
    | 'book'
    | 'heart'
    | 'star'
    | 'target'
    | 'palette'
    | 'coffee'
    | 'music'
    | 'rocket';

export interface Project {
    id: string;
    owner: string;
    name: string;
    key: string;
    description: string;
    icon: ProjectIconName;
    color: string;
    position: number;
    is_archived: boolean;
    tasks_count: number;
    members: ProjectMember[];
    created_at: string;
    updated_at: string;
}

export interface ProjectMember {
    id: string;
    username: string;
    display_name: string;
}

export type CreateProject = Pick<Project, 'name' | 'key' | 'description' | 'color' | 'icon'>;
