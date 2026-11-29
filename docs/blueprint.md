# **App Name**: Al-Buouje Association System

## Core Features:

- Member Search: Search for members by name with autocomplete functionality to prevent duplicates and ensure data accuracy. Autocompletion acts as a tool by prompting the LLM to incorporate possible member names to ensure search term correctness.
- Add New Member: Add a new member to the system, with strict duplicate prevention based on the full name.
- Payment Tracking: Record and track member payments, displaying payment status and history.
- Data Editing: Administrators can modify member details, including name, year, phone, and amount paid.
- Messaging Center: Send messages to members via WhatsApp or SMS, including payment status and other relevant information.
- Staff Management: Manage staff accounts, including adding, editing, and deleting staff members (admin role only).
- Financial Reports: Generate financial reports, including total members, paid members, unpaid members, total balance, and remaining balance.

## Style Guidelines:

- Primary color: Blue (#1A73E8), inspired by the organization's identity, conveying trust and stability. This recognizable branding color helps build confidence and is balanced between professional and friendly.
- Background color: Light gray (#F8F9FA) to provide a clean and modern backdrop, ensuring readability and visual comfort.
- Accent color: Green (#34A853) for positive actions like payment confirmations, creating a sense of progress and success.
- Body and headline font: 'Cairo' (sans-serif) for a clear and modern Arabic typeface, ensuring readability and a contemporary feel, in accordance with the user's explicit request. Note: currently only Google Fonts are supported.
- Use clear and relevant icons from a library, with visual affordance for primary functions like searching, adding, and editing. All iconography should be implemented in SVG.
- Implement a responsive layout that adapts to different screen sizes, ensuring a seamless experience across devices.
- Subtle transitions and animations to enhance user experience, such as loading spinners, and confirmation animations to provide visual feedback.