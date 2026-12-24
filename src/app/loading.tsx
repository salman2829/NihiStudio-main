export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 animate-pulse">
      <div className="h-10 w-64 bg-[#FAF7F5] rounded-xl mx-auto" />
      <div className="h-4 w-96 max-w-full bg-[#FAF7F5] rounded-lg mx-auto" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 pt-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-3xl p-4 border border-[#EFE9E6] space-y-3">
            <div className="aspect-square w-full bg-[#FAF7F5] rounded-2xl" />
            <div className="h-3 w-20 bg-[#FAF7F5] rounded" />
            <div className="h-4 w-3/4 bg-[#FAF7F5] rounded" />
            <div className="h-5 w-1/3 bg-[#FAF7F5] rounded pt-2" />
          </div>
        ))}
      </div>
    </div>
  );
}
