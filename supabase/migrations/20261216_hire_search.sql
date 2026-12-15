-- Hire page search: fast "contains" search on course and skills for students on the job-referral list.
-- pg_trgm lets ILIKE '%revit%' use an index instead of scanning every row.
create extension if not exists pg_trgm;

create index if not exists students_hire_course_trgm on public.students using gin (course gin_trgm_ops) where job = 'yes';
create index if not exists students_hire_skills_trgm on public.students using gin (skills gin_trgm_ops) where job = 'yes';
-- list order for the page (newest update first), only approved students
create index if not exists students_hire_list on public.students (updated_at desc) where job = 'yes';
