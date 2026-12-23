import { FileUp, Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { AddCourseForm } from '../components/AddCourse.tsx'
import { Button, Empty, Modal, PageHead, Sample } from '../components/ui.tsx'
import { UploadModal } from '../components/Upload.tsx'
import { useStore } from '../lib/store.ts'
import { CourseGrid } from './Dashboard.tsx'
import { FileList } from './Course.tsx'

export function Courses() {
  const s = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const [adding, setAdding] = useState(false)
  const recent = [...s.files].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 6)
  return (
    <>
      <PageHead title="My courses" sub={<>What sir posts, sorted by course. {s.demo && <Sample>Sample courses and files</Sample>}</>}><Button look="line" onClick={() => setAdding(true)}><Plus size={19} />Add a course</Button><Button onClick={() => setParams({ upload: '' })}><FileUp size={18} />Upload a PDF</Button></PageHead>
      {s.courses.length ? <CourseGrid /> : <Empty title="No courses yet">Add your first one. Bunk will find a way to bunk it.<br /><Button onClick={() => setAdding(true)}>Add a course</Button></Empty>}
      {recent.length > 0 && <section className="mt-8"><h2 className="mb-3 text-2xl font-bold">Latest files</h2><FileList files={recent} showCourse /></section>}
      {adding && <Modal title="Add a course" onClose={() => setAdding(false)}><AddCourseForm onAdded={(id) => { setAdding(false); nav(`/courses/${id}`) }} /></Modal>}
      {params.has('upload') && <UploadModal onClose={() => setParams({}, { replace: true })} />}
    </>
  )
}
