export interface Group {
  id: number;
  name: string;
  createdBy: number;
  createdAt: Date;
}

export interface GroupSummary extends Group {
  myBalance: number; // paise; positive = you are owed, negative = you owe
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
