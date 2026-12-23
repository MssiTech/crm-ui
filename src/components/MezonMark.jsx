// Mezon belgisi — tarozi (o'lchov va adolat). .logo qutisi ichida oq rangda chiziladi (currentColor).
// Favicon bilan bir xil: public/favicon.svg
export default function MezonMark({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 6V19M8 19h8M4 8.5 12 5l8 3.5M4 8.5V12M20 8.5V12" />
      <path d="M1.2 12.5h5.6a2.8 2.8 0 0 1-5.6 0ZM17.2 12.5h5.6a2.8 2.8 0 0 1-5.6 0Z" fill="currentColor" strokeWidth="1.4" />
    </svg>
  )
}
