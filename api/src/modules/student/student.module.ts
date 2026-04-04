import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Student, StudentSchema } from './schemas/student.schema';
import { ClassRoom, ClassRoomSchema } from '../class/schemas/class.schema';
import { Major, MajorSchema } from '../major/schemas/major.schema';
import { Faculty, FacultySchema } from '../faculty/schemas/faculty.schema';
import { User, UserSchema } from '../user/schemas/user.schema';
import { Auth, AuthSchema } from '../auth/schemas/auth.schema';
import { StudentService } from './services/student.service';
import { AdminStudentController, StudentController } from './controllers/student.controller';

@Module({
  imports: [MongooseModule.forFeature([
    { name: Student.name, schema: StudentSchema },
    { name: ClassRoom.name, schema: ClassRoomSchema },
    { name: Major.name, schema: MajorSchema },
    { name: Faculty.name, schema: FacultySchema },
    { name: User.name, schema: UserSchema },
    { name: Auth.name, schema: AuthSchema },
  ])],
  controllers: [AdminStudentController, StudentController],
  providers: [StudentService],
  exports: [StudentService]
})
export class StudentModule {}
