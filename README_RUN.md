# How to Run Virtual ICU Project

## Prerequisites
- Node.js installed (v16 or higher recommended)
- MongoDB installed and running locally on port 27017 (or update `.env` in server)

## Setup Instructions

1. **Unzip the project**
   Extract the contents of `virtual_icu_project.zip` to a folder.

2. **Server Setup**
   Open a terminal and run:
   ```bash
   cd server
   npm install
   ```
   *Note: Ensure you have a `.env` file in the `server` directory with `PORT`, `MONGO_URI`, and `JWT_SECRET` defined. Example:*
   ```
   PORT=5002
   MONGO_URI=mongodb://localhost:27017/virtual_icu
   JWT_SECRET=your_secret_key
   ```

3. **Client Setup**
   Open a new terminal tab/window and run:
   ```bash
   cd client
   npm install
   ```

4. **Load sample accounts**
   With MongoDB running, from the `server` directory run:
   ```bash
   npm run seed:sample
   ```
   This creates one admin, five doctors, and five patients. The credentials are
   listed in [`SAMPLE_LOGIN_INFO.txt`](./SAMPLE_LOGIN_INFO.txt). The seed
   intentionally clears existing users, patients, schedules, and appointments
   before inserting the sample data.

## Running the Application

1. **Start the Backend (Server)**
   In the `server` terminal:
   ```bash
   npm run dev
   ```
   *Expected output: Server running on port 5002*

2. **Start the Frontend (Client)**
   In the `client` terminal:
   ```bash
   npm run dev
   ```
   *Expected output: Application running at http://localhost:5173*

3. **Access the App**
   On the host computer, find its Wi-Fi IPv4 address (for example
   `172.20.10.4`) and open `http://<HOST-IP>:5173` on every device connected
   to the same hotspot. The client automatically uses that same host/IP for
   API and socket connections.

   If the page is unreachable, allow Node.js through Windows Firewall on
   private networks and confirm the hotspot has client isolation disabled.
