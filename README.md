# ARduino

## Overview 
We implemented occlusion in video pass-through AR, building on top of [homework assignments](https://github.com/computational-imaging/EE267-Spring2024)

## Setup 
We use Python 3.9 and use `pip install -r requirements.txt` to install python dependencies. We use the [HMD](https://stanford.edu/class/ee267/hardware.html) provided in class as well as our own [Intel RealSense Depth Camera (D435)](https://www.intelrealsense.com/depth-camera-d435/).

## To Run 
Run the server in your Python environment using the following command: 
`python video_server.py`. Navigate to render.html in the home directory and click on it to display our project. You should begin to see real-time camera stream from the depth sensor. Connect the class-provided HMD, and drag the page to the headset display. 
