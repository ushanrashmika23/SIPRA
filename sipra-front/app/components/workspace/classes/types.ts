export interface ClassItem {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  is_active: boolean;
  class_fee: string | number;
  createdAt: string;
  updatedAt: string;
  _count?: {
    classStudents: number;
  };
}

export interface ClassPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
