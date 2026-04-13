import { PaymentStatusLabel, UserRole } from 'src/shared/domain/types/enums';

export const CLASS_REPOSITORY = 'CLASS_REPOSITORY';

export interface ClassProfessorRecord {
  id: string;
  name: string;
  email: string;
  specialty: string | null;
  avatarUrl: string | null;
}

export interface ClassStudentRecord {
  id: string;
  name: string;
  email: string;
  paymentStatus: PaymentStatusLabel;
  nextDueAt: Date | null;
}

export interface ClassRecord {
  id: string;
  name: string;
  level: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  room: string;
  professor: ClassProfessorRecord;
  students: ClassStudentRecord[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassListFilters {
  level?: string;
  professorId?: string;
}

export interface SaveClassInput {
  name?: string;
  level?: string;
  professorId?: string;
  dayOfWeek?: string;
  startTime?: string;
  endTime?: string;
  room?: string;
}

export interface UserRoleReference {
  id: string;
  role: UserRole;
}

export interface ClassRepository {
  list(filters: ClassListFilters): Promise<ClassRecord[]>;
  findById(id: string): Promise<ClassRecord | null>;
  create(input: Required<SaveClassInput>): Promise<ClassRecord>;
  update(id: string, input: SaveClassInput): Promise<ClassRecord>;
  enrollStudent(classId: string, studentId: string): Promise<void>;
  removeStudent(classId: string, studentId: string): Promise<void>;
  listProfessorClasses(professorId: string): Promise<ClassRecord[]>;
  listStudentClasses(studentId: string): Promise<ClassRecord[]>;
  findProfessorById(professorId: string): Promise<UserRoleReference | null>;
  findStudentById(studentId: string): Promise<UserRoleReference | null>;
  isProfessorOwner(classId: string, professorId: string): Promise<boolean>;
  isStudentEnrolled(classId: string, studentId: string): Promise<boolean>;
}
