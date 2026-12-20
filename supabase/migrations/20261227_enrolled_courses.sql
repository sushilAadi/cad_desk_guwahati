-- Courses the student actually joined (admin ticks them when Enrolled). Empty = not set yet; the courses asked for are in courses/course.
alter table public.enquiries add column if not exists enrolled_courses text[];
