#include "OrientationTracker.h"

OrientationTracker::OrientationTracker(double imuFilterAlphaIn,  bool simulateImuIn) :

  imu(),
  gyr{0,0,0},
  acc{0,0,0},
  gyrBias{0,0,0},
  gyrVariance{0,0,0},
  accBias{0,0,0},
  accVariance{0,0,0},
  previousTimeImu(0),
  imuFilterAlpha(imuFilterAlphaIn),
  deltaT(0.0),
  simulateImu(simulateImuIn),
  simulateImuCounter(0),
  flatlandRollGyr(0),
  flatlandRollAcc(0),
  flatlandRollComp(0),
  quaternionGyr{1,0,0,0},
  eulerAcc{0,0,0},
  quaternionComp{1,0,0,0}

  {

}

void OrientationTracker::initImu() {
  imu.init();
}


/**
 * TODO: see documentation in header file
 */
void OrientationTracker::measureImuBiasVariance() {

  //check if imu.read() returns true
  //then read imu.gyrX, imu.accX, ...

  double gyr_0_sum = 0; double gyr_1_sum = 0; double gyr_2_sum = 0; 
  double acc_0_sum = 0; double acc_1_sum = 0; double acc_2_sum = 0; 

  double gyr_0_meas_sqr = 0, gyr_1_meas_sqr = 0, gyr_2_meas_sqr = 0;
  double acc_0_meas_sqr = 0, acc_1_meas_sqr = 0, acc_2_meas_sqr = 0;

  int total_readings = 0; 

  while (total_readings < 1000)
  {
    if (imu.read() == true)
    {
      gyr_0_sum += imu.gyrX;
      gyr_1_sum += imu.gyrY;
      gyr_2_sum += imu.gyrZ;

      acc_0_sum += imu.accX;
      acc_1_sum += imu.accY;
      acc_2_sum += imu.accZ;

      gyr_0_meas_sqr += imu.gyrX*imu.gyrX;
      gyr_1_meas_sqr += imu.gyrY*imu.gyrY;
      gyr_2_meas_sqr += imu.gyrZ*imu.gyrZ; 

      acc_0_meas_sqr += imu.accX*imu.accX;
      acc_1_meas_sqr += imu.accY*imu.accY;
      acc_2_meas_sqr += imu.accZ*imu.accZ; 

      total_readings++; 
    }
  }

  gyrBias[0] = gyr_0_sum / total_readings; 
  gyrBias[1] = gyr_1_sum / total_readings;
  gyrBias[2] = gyr_2_sum / total_readings;

  accBias[0] = acc_0_sum / total_readings; 
  accBias[1] = acc_1_sum / total_readings; 
  accBias[2] = acc_2_sum / total_readings; 

  gyrVariance[0] = gyr_0_meas_sqr / total_readings - gyrBias[0]*gyrBias[0];
  gyrVariance[1] = gyr_1_meas_sqr / total_readings - gyrBias[1]*gyrBias[1];
  gyrVariance[2] = gyr_2_meas_sqr / total_readings - gyrBias[2]*gyrBias[2];

  accVariance[0] = acc_0_meas_sqr / total_readings - accBias[0]*accBias[0];
  accVariance[1] = acc_1_meas_sqr / total_readings - accBias[1]*accBias[1];
  accVariance[2] = acc_2_meas_sqr / total_readings - accBias[2]*accBias[2];

}

void OrientationTracker::setImuBias(double bias[3]) {

  for (int i = 0; i < 3; i++) {
    gyrBias[i] = bias[i];
  }

}

void OrientationTracker::resetOrientation() {

  flatlandRollGyr = 0;
  flatlandRollAcc = 0;
  flatlandRollComp = 0;
  quaternionGyr = Quaternion();
  eulerAcc[0] = 0;
  eulerAcc[1] = 0;
  eulerAcc[2] = 0;
  quaternionComp = Quaternion();

}

bool OrientationTracker::processImu() {

  if (simulateImu) {

    //get imu values from simulation
    updateImuVariablesFromSimulation();

  } else {

    //get imu values from actual sensor
    if (!updateImuVariables()) {

      //imu data not available
      return false;

    }

  }

  //run orientation tracking algorithms
  updateOrientation();

  return true;

}

void OrientationTracker::updateImuVariablesFromSimulation() {

    deltaT = 0.002;
    //get simulated imu values from external file
    for (int i = 0; i < 3; i++) {
      gyr[i] = imuData[simulateImuCounter + i];
    }
    simulateImuCounter += 3;
    for (int i = 0; i < 3; i++) {
      acc[i] = imuData[simulateImuCounter + i];
    }
    simulateImuCounter += 3;
    simulateImuCounter = simulateImuCounter % nImuSamples;

    //simulate delay
    delay(1);

}

/**
 * TODO: see documentation in header file
 */
bool OrientationTracker::updateImuVariables() {

  //sample imu values
  if (!imu.read()) {
  // return false if there's no data
    return false;
  }

  //call micros() to get current time in microseconds
  double cur_time = micros() / 1000000.0; 
  //update:
  deltaT = cur_time - previousTimeImu; 
  previousTimeImu = cur_time; 
  

  //read imu.gyrX, imu.accX ...
  //update:

  // You also need to appropriately modify the update of gyr as instructed in (2.1.3).
  gyr[0] = imu.gyrX - gyrBias[0];
  gyr[1] = imu.gyrY - gyrBias[1];
  gyr[2] = imu.gyrZ - gyrBias[2];

  acc[0] = imu.accX;
  acc[1] = imu.accY;
  acc[2] = imu.accZ;

  return true;

}


/**
 * TODO: see documentation in header file
 */
void OrientationTracker::updateOrientation() {

  //call functions in OrientationMath.cpp.
  //use only class variables as arguments to functions.

  //update:
  flatlandRollGyr = computeFlatlandRollGyr(flatlandRollGyr, gyr, deltaT); 
  flatlandRollAcc = computeFlatlandRollAcc(acc); 

  flatlandRollComp = computeFlatlandRollComp(flatlandRollComp, gyr, flatlandRollAcc, deltaT, imuFilterAlpha);

  updateQuaternionGyr(quaternionGyr, gyr, deltaT);
  
  eulerAcc[0] = computeAccPitch(acc);
  eulerAcc[2] = computeAccRoll(acc);
  
  updateQuaternionComp(quaternionComp, gyr, acc, deltaT, imuFilterAlpha);




}
