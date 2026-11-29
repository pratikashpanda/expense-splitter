export interface Group {
  id: number;
  name: string;
  createdBy: number;
  createdAt: Date;
}

export interface GroupMember {
  id: number;
  name: string;
  email: string;
  joinedAt: Date;
}

export interface GroupDetails extends Group {
  members: GroupMember[];
}
