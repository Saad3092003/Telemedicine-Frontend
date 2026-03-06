import { useEffect, useState, useContext } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";
import { JitsiMeeting } from "@jitsi/react-sdk";

const AppointmentDetail = () => {
  const { id } = useParams();
  const { backendUrl, token, userId } = useContext(AppContext);
  const [appointment, setAppointment] = useState(null);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [isRatingSubmitted, setIsRatingSubmitted] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  const getAppointment = async () => {
    const { data } = await axios.get(
      `${backendUrl}/api/user/appointment/${id}`,
      { headers: { token } },
    );
    if (data.success) {
      setAppointment(data.appointment);
      // Check if already rated
      if (data.appointment.rating && data.appointment.rating.stars > 0) {
        setRating(data.appointment.rating.stars);
        setFeedback(data.appointment.rating.feedback);
        setIsRatingSubmitted(true);
      }
    }
  };

  useEffect(() => {
    if (token) getAppointment();
  }, [token, id]);

  const handleSubmitRating = async () => {
    if (rating === 0) {
      toast.error("Please select a rating");
      return;
    }

    setIsSubmittingRating(true);
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/user/add-rating`,
        {
          appointmentId: id,
          userId,
          stars: rating,
          feedback,
        },
        { headers: { token } },
      );

      if (data.success) {
        toast.success("Thank you for your feedback!");
        setIsRatingSubmitted(true);
        getAppointment(); // Refresh appointment data
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error("Failed to submit rating");
    } finally {
      setIsSubmittingRating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* HEADER CARD */}
        <div className="bg-white rounded-xl shadow p-5">
          <h2 className="text-xl font-semibold mb-4">Your Appointment</h2>

          {appointment && (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-medium">
                  Dr. {appointment.docData.name}
                </p>
                <p className="text-sm text-gray-500">
                  {appointment.slotDate} • {appointment.slotTime}
                </p>
              </div>

              {/* STATUS BADGE */}
              <span className="px-3 py-1 text-xs rounded-full bg-green-100 text-green-700">
                Live Consultation
              </span>
            </div>
          )}
        </div>
        {/* INFO / INSTRUCTIONS */}
        {appointment?.videoStatus === "ongoing" && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
            Your doctor has started the video consultation. Please ensure your
            camera and microphone are enabled and you are in a quiet place.
          </div>
        )}
        {/* VIDEO AREA */}
        {appointment &&
          appointment.videoRoomId &&
          appointment.videoStatus === "ongoing" && (
            <div className="bg-black rounded-xl overflow-hidden shadow">
              <JitsiMeeting
                domain="meet.jit.si"
                roomName={appointment.videoRoomId}
                configOverwrite={{
                  startWithAudioMuted: false,
                  startWithVideoMuted: false,
                  prejoinPageEnabled: false,
                  disableAudioLevels: true,
                }}
                interfaceConfigOverwrite={{
                  SHOW_JITSI_WATERMARK: false,
                  MOBILE_APP_PROMO: false,
                  DISABLE_JOIN_LEAVE_NOTIFICATIONS: false,
                }}
                userInfo={{
                  displayName: "Patient",
                }}
                getIFrameRef={(iframeRef) => {
                  iframeRef.style.height = "500px";
                  iframeRef.style.width = "100%";
                  iframeRef.style.border = "none";
                }}
              />
            </div>
          )}
        {/* WAITING STATE */}
        {appointment && appointment.videoStatus == "not_started" && (
          <div className="bg-white rounded-xl shadow p-6 text-center">
            <p className="text-gray-600">
              Waiting for the doctor to start the video consultation.
            </p>
            <p className="text-sm text-gray-400 mt-1">
              This page will update automatically.
            </p>
          </div>
        )}
        {appointment?.videoStatus === "completed" &&
          appointment?.prescription && (
            <div className="bg-white rounded-xl shadow p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Consultation Summary</h3>
                <span className="px-3 py-1 text-xs rounded-full bg-green-100 text-green-700">
                  Completed
                </span>
              </div>

              {/* PRESCRIBED DATE */}
              <p className="text-sm text-gray-500">
                Prescribed on{" "}
                {new Date(
                  appointment.prescription.prescribedAt,
                ).toLocaleString()}
              </p>

              {/* MEDICINES */}
              <div>
                <h4 className="text-sm font-medium mb-2">
                  Prescribed Medicines
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                  {appointment.prescription.medicines.map((med, idx) => (
                    <li key={idx}>{med}</li>
                  ))}
                </ul>
              </div>

              {/* REMEDIES */}
              <div>
                <h4 className="text-sm font-medium mb-1">Remedies / Advice</h4>
                <p className="text-sm text-gray-700">
                  {appointment.prescription.remedies || "—"}
                </p>
              </div>

              {/* NOTES */}
              <div>
                <h4 className="text-sm font-medium mb-1">Doctor’s Notes</h4>
                <p className="text-sm text-gray-700">
                  {appointment.prescription.notes || "—"}
                </p>
              </div>
            </div>
          )}
        {/* RATING SECTION - Shown when consultation is completed */}
        {appointment?.videoStatus === "completed" && (
          <div className="bg-white rounded-xl shadow p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Share Your Feedback</h3>
              {isRatingSubmitted && (
                <span className="px-3 py-1 text-xs rounded-full bg-blue-100 text-blue-700">
                  Feedback Submitted
                </span>
              )}
            </div>

            {/* STAR RATING */}
            <div>
              <label className="block text-sm font-medium mb-3">
                How was your experience with Dr. {appointment.docData.name}?
              </label>
              <div className="flex gap-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => {
                      if (!isRatingSubmitted) setRating(star);
                    }}
                    disabled={isRatingSubmitted}
                    className={`transition-all ${
                      star <= rating ? "text-yellow-400" : "text-gray-300"
                    } ${
                      isRatingSubmitted
                        ? "cursor-not-allowed"
                        : "cursor-pointer hover:text-yellow-300"
                    }`}
                  >
                    <svg className="w-8 h-8 fill-current" viewBox="0 0 20 20">
                      <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                    </svg>
                  </button>
                ))}
              </div>
              {rating > 0 && !isRatingSubmitted && (
                <p className="text-sm text-gray-600 mt-2">
                  {rating === 1 && "Poor"}
                  {rating === 2 && "Fair"}
                  {rating === 3 && "Good"}
                  {rating === 4 && "Very Good"}
                  {rating === 5 && "Excellent"}
                </p>
              )}
              {isRatingSubmitted && (
                <p className="text-sm text-gray-600 mt-2">
                  Your rating: {rating} star{rating !== 1 ? "s" : ""}
                </p>
              )}
            </div>

            {/* FEEDBACK TEXT */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Additional Feedback (Optional)
              </label>
              <textarea
                disabled={isRatingSubmitted}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Share your experience, concerns, or suggestions..."
                className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                rows="4"
              />
              <p className="text-xs text-gray-500 mt-1">
                {feedback.length}/500
              </p>
            </div>

            {/* SUBMIT BUTTON */}
            {!isRatingSubmitted && (
              <button
                onClick={handleSubmitRating}
                disabled={isSubmittingRating || rating === 0}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {isSubmittingRating ? "Submitting..." : "Submit Feedback"}
              </button>
            )}
          </div>
        )}{" "}
      </div>
    </div>
  );
};

export default AppointmentDetail;
