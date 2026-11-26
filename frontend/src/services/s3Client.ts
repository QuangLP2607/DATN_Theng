import axios from "axios";

const s3Client = axios.create({
  withCredentials: false,
});

export default s3Client;
