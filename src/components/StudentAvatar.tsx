import React from 'react';
import { StudentRecord } from '../types/journal';

interface StudentAvatarProps {
  student: Pick<StudentRecord, 'fullName' | 'gender' | 'photoUrl'>;
  sizeClass?: string;
  className?: string;
}

const DEFAULT_AVATAR_MALE = '/assets/aistudio/youth_88d356b9.png';
const DEFAULT_AVATAR_FEMALE = '/assets/aistudio/girl_a7eec6a2.png';

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  student,
  sizeClass = 'h-10 w-10',
  className = '',
}) => {
  const isCustomPhoto = Boolean(student.photoUrl);
  const src =
    student.photoUrl ||
    (student.gender === 'L' ? DEFAULT_AVATAR_MALE : DEFAULT_AVATAR_FEMALE);

  return (
    <img
      src={src}
      alt={`Avatar ${student.fullName}`}
      className={`${sizeClass} shrink-0 rounded-full border border-slate-200/75 bg-white/85 dark:border-slate-700/80 dark:bg-slate-800/90 ${
        isCustomPhoto ? 'object-cover' : 'object-contain p-1'
      } ${className}`}
    />
  );
};
