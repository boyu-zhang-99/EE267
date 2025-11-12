import cv2
from flask import Flask, Response, send_file
from flask_cors import CORS  # Import CORS

app = Flask(__name__)
CORS(app)  # Add this line to enable CORS for all routes

# Video file path
video_path = 'videos/video.mp4'

cap = cv2.VideoCapture(video_path)

def get_frame():
    success, frame = cap.read()
    if not success:
        cap.set(cv2.CAP_PROP_POS_FRAMES, 0)  # Loop the video
        success, frame = cap.read()
    ret, buffer = cv2.imencode('img_left.jpg', frame)
    return buffer.tobytes()

@app.route('/frame')
def frame():
    frame_data = get_frame()
    return Response(frame_data, mimetype='image/jpeg')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
