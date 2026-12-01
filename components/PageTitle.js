export default function PageTitle({ children }) {
  return (
    <h1 className="font-serif text-3xl leading-9 font-normal tracking-tight text-gray-900 sm:text-4xl sm:leading-10 md:text-5xl md:leading-14 dark:text-gray-100">
      {children}
    </h1>
  )
}
