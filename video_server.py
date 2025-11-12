## License: Apache 2.0. See LICENSE file in root directory.
## Copyright(c) 2015-2017 Intel Corporation. All Rights Reserved.

###############################################
##      Open CV and Numpy integration        ##
###############################################

import pyrealsense2 as rs
import numpy as np
import cv2
from flask import Flask, Response, jsonify
from flask_cors import CORS  # Import CORS
import base64 
import io

app = Flask(__name__)
CORS(app)  # Add this line to enable CORS for all routes

# Video file path
video_path = 'videos/video.mp4'

cap = cv2.VideoCapture(video_path)

# Configure depth and color streams
pipeline = rs.pipeline()
config = rs.config()

# Get device product line for setting a supporting resolution
pipeline_wrapper = rs.pipeline_wrapper(pipeline)
pipeline_profile = config.resolve(pipeline_wrapper)
device = pipeline_profile.get_device()
device_product_line = str(device.get_info(rs.camera_info.product_line))

found_rgb = False
for s in device.sensors:
    if s.get_info(rs.camera_info.name) == 'RGB Camera':
        found_rgb = True
        break
if not found_rgb:
    print("The demo requires Depth camera with Color sensor")
    exit(0)

config.enable_stream(rs.stream.depth, 640, 480, rs.format.z16, 30)
config.enable_stream(rs.stream.color, 640, 480, rs.format.bgr8, 30)


profile = pipeline.start(config)

depth_sensor = profile.get_device().first_depth_sensor()
depth_scale = depth_sensor.get_depth_scale()
print("Depth Scale is: " , depth_scale)

align_to = rs.stream.color
align = rs.align(align_to)

def get_frame():

    while True:

        # Wait for a coherent pair of frames: depth and color
        frames = pipeline.wait_for_frames()
        #depth_frame_n_aligned = frames.get_depth_frame()
        aligned_frames = align.process(frames)

        depth_frame =  aligned_frames.get_depth_frame()
        
        color_frame = aligned_frames.get_color_frame()
        if not depth_frame or not color_frame:
            continue

        # Convert images to numpy arrays
        depth_image = np.asanyarray(depth_frame.get_data(),dtype=np.uint16)
        #depth_image2 = np.asanyarray(depth_frame_n_aligned.get_data())
        color_image = np.asanyarray(color_frame.get_data())
        # Apply colormap on depth image (image must be converted to 8-bit per pixel first)
        depth_colormap = cv2.applyColorMap(cv2.convertScaleAbs(depth_image, alpha=0.03), cv2.COLORMAP_JET)

        depth_colormap_dim = depth_colormap.shape
        color_colormap_dim = color_image.shape

        # If depth and color resolutions are different, resize color image to match depth image for display
        if depth_colormap_dim != color_colormap_dim:
            resized_color_image = cv2.resize(color_image, dsize=(depth_colormap_dim[1], depth_colormap_dim[0]), interpolation=cv2.INTER_AREA)
            color_image = resized_color_image

        # Show images
        # print(depth_image)
        #print(color_image.shape)
        # cv2.imwrite('rgb_img.jpg', color_image)
        # cv2.imwrite('depth_img.jpg', depth_image)
        # cv2.imwrite('depth_img_2.jpg', depth_image2)
        
        #cv2.waitKey(1)
        ret, buffer1 = cv2.imencode('.jpg', color_image)
        depth_image = cv2.convertScaleAbs(depth_image,alpha=0.1)
        depth_image2 = cv2.medianBlur(depth_image, 11)
        ret, buffer2 = cv2.imencode('.jpg', depth_image2)

        return base64.b64encode(buffer1).decode('utf-8'), base64.b64encode(buffer2).decode('utf-8')


@app.route('/frame')
def frame():
    rgb_data, depth_data = get_frame()
    return jsonify({'rgb_frame': rgb_data,'depth_frame': depth_data})
    #return Response(frame_data, mimetype='image/jpeg')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)


