/* eslint-disable @next/next/no-page-custom-font */
// Material Symbols subset: any new icon name used in this route must be added to icon_names (alphabetical).
const MATERIAL_SYMBOLS_URL =
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&icon_names=assignment_turned_in,calendar_month,calendar_today,chat_bubble,chevron_right,currency_rupee,dashboard,description,edit,language,logout,menu_book,people,play_circle,quiz,schedule,school,skip_next,skip_previous,space_dashboard,timer,video_call,videocam&display=swap";

export default function Layout({ children }) {
  return (
    <>
      <link rel="stylesheet" href={MATERIAL_SYMBOLS_URL} precedence="default" />
      {children}
    </>
  );
}
