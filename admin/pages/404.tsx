import Link from 'next/link';

export default function Custom404() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-6xl font-bold text-gray-200">404</h1>
      <p className="text-xl font-semibold text-gray-700">Trang không tồn tại</p>
      <p className="text-gray-500">Trang bạn tìm kiếm không tồn tại hoặc đã bị xóa.</p>
      <Link
        href="/dashboard"
        className="mt-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
      >
        Quay về Dashboard
      </Link>
    </div>
  );
}
